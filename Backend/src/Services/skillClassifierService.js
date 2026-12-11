import groq from '../Config/groq.js';

export const CANONICAL_SKILL_GROUPS = [
    'Communication',
    'English Proficiency',
    'Confidence & Delivery',
    'Presentation',
    'Teamwork & Leadership',
    'Body Language',
    'Technical & WeXL',
    'General Soft Skills'
];

const GROUP_LOOKUP = new Map(CANONICAL_SKILL_GROUPS.map(g => [g.toLowerCase(), g]));

/**
 * Deterministic keyword fallback when Groq is unavailable or returns an unexpected group.
 */
export function fallbackClassifyCriterion(criteria = '', activityTitle = '') {
    const text = `${criteria} ${activityTitle}`.toLowerCase();

    if (/\b(english|grammar|vocab|vocabulary|reading|writing|verbal|fluency|comprehension)\b/.test(text)) {
        return 'English Proficiency';
    }
    if (/\b(wexl|we xl|technical|coding|aptitude|endline|baseline|assessment|score|test)\b/.test(text)) {
        return 'Technical & WeXL';
    }
    if (/\b(presentation|slide|deck|pitch|demo|visual)\b/.test(text)) {
        return 'Presentation';
    }
    if (/\b(team|group|leader|leadership|collab|collaboration|gd|discussion)\b/.test(text)) {
        return 'Teamwork & Leadership';
    }
    if (/\b(gesture|posture|eye contact|body|expression|non-verbal|nonverbal)\b/.test(text)) {
        return 'Body Language';
    }
    if (/\b(confidence|nervous|stage|bold|delivery|tone|voice|clarity|tmay)\b/.test(text)) {
        return 'Confidence & Delivery';
    }
    if (/\b(comm|communication|speaking|listening|interview|interaction)\b/.test(text)) {
        return 'Communication';
    }

    return 'General Soft Skills';
}

function normalizeGroupName(rawGroup) {
    if (!rawGroup || typeof rawGroup !== 'string') return null;
    const direct = GROUP_LOOKUP.get(rawGroup.trim().toLowerCase());
    if (direct) return direct;

    // Partial match against canonical group names
    const lower = rawGroup.trim().toLowerCase();
    for (const group of CANONICAL_SKILL_GROUPS) {
        if (group.toLowerCase().includes(lower) || lower.includes(group.toLowerCase())) {
            return group;
        }
    }
    return null;
}

/**
 * Uses Groq AI to classify teacher-defined rubric criteria into canonical soft-skill groups.
 * Falls back to deterministic keyword matching if the AI call fails.
 */
export async function classifyRubricSkillGroups(rubrics, activityTitle = '', activityType = '') {
    if (!Array.isArray(rubrics) || rubrics.length === 0) return rubrics;

    const criteriaToClassify = rubrics
        .filter(r => r?.criteria && !normalizeGroupName(r.skillGroup))
        .map(r => r.criteria.trim());

    let aiMappings = {};

    if (criteriaToClassify.length > 0 && process.env.GROQ_API_KEY) {
        try {
            const prompt = `You are a soft-skills curriculum classifier. Map each teacher-provided evaluation criterion to the SINGLE best matching canonical skill group from this exact list:
${JSON.stringify(CANONICAL_SKILL_GROUPS)}

Activity Context:
- Title: "${activityTitle}"
- Type: "${activityType}"
- Criteria: ${JSON.stringify(criteriaToClassify)}

Return ONLY a valid JSON object with a "mappings" key mapping each exact criterion string to one of the canonical skill groups above. Example:
{"mappings": {"English Score (1)": "English Proficiency", "TMAY": "Confidence & Delivery"}}`;

            const completion = await groq.chat.completions.create({
                model: 'openai/gpt-oss-20b',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                max_tokens: 400,
                response_format: { type: 'json_object' }
            });

            const content = (completion.choices[0]?.message?.content || '{}')
                .replace(/```json/g, '')
                .replace(/```/g, '')
                .trim();

            const parsed = JSON.parse(content);
            if (parsed && typeof parsed.mappings === 'object' && parsed.mappings !== null) {
                aiMappings = parsed.mappings;
            }
        } catch (err) {
            console.warn('Groq skill classification failed, using fallback:', err.message);
        }
    }

    return rubrics.map(rubric => {
        if (!rubric?.criteria) return rubric;

        const existing = normalizeGroupName(rubric.skillGroup);
        if (existing) {
            return { ...rubric, skillGroup: existing };
        }

        const aiGroup = normalizeGroupName(aiMappings[rubric.criteria] || aiMappings[rubric.criteria.trim()]);
        const skillGroup = aiGroup || fallbackClassifyCriterion(rubric.criteria, activityTitle);

        return {
            ...rubric,
            skillGroup
        };
    });
}
