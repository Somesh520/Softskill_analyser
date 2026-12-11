"use client";
import React, { useState } from 'react';
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer } from 'recharts';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  Award,
  Activity,
  CheckCircle2,
  AlertCircle,
  Loader,
  Search,
  X } from 'lucide-react';
import { getTeacherReportsSummary, getClasses } from '../../../api/teacherApi';
import { useAuth } from '../../../context/AuthContext';

const TeacherReports = () => {
  const router = useRouter();
  const { user: teacherData } = useAuth();
  const [selectedClass, setSelectedClass] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAllStandingsModal, setShowAllStandingsModal] = useState(false);

  // Fetch classes list via TanStack Query
  const { data: classList = [], isLoading: classesLoading } = useQuery({
    queryKey: ['teacherClasses'],
    queryFn: getClasses,
    enabled: !!teacherData });

  // Fetch reports summary based on selected class
  const { data: summary = {}, isLoading: summaryLoading, error: queryError } = useQuery({
    queryKey: ['teacherReportsSummary', selectedClass],
    queryFn: () => getTeacherReportsSummary(selectedClass),
    enabled: !!teacherData });

  const loading = classesLoading || summaryLoading;
  const error = queryError ? queryError.message : null;

  // Extract stats and lists from summary
  const stats = summary.stats || null;
  const activities = summary.activityPerformance || [];
  const classPerformance = summary.classPerformance || [];
  const scoringTrend = summary.scoringTrend || [];
  const criteriaBreakdown = summary.criteriaBreakdown || [];
  const completionRate = summary.completionRate || null;
  const improvement = summary.improvement || null;
  const topCriterion = summary.topCriterion || null;
  const allStudents = summary.allStudents || [];
  const filteredStudents = allStudents.filter(student => 
    student.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    student.rollNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const driftAlerts = summary.driftAlerts || [];
  const skillAnalytics = summary.skillAnalytics || [];
  const strongestSkill = skillAnalytics.length > 0 ? skillAnalytics[0] : null;
  const weakestSkill = skillAnalytics.length > 1 ? skillAnalytics[skillAnalytics.length - 1] : null;

  // Default stats if data not loaded
  const teacherStats = stats ? [
    { label: 'Total Activities', value: stats.totalActivities.toString(), change: `+${stats.totalActivities}` },
    { label: 'Total Classes', value: stats.totalClasses.toString(), change: 'Assigned' },
    { label: 'Avg Student Score', value: `${stats.avgScore}%`, change: '+8%' },
    { label: 'Activities Graded', value: stats.totalSubmissions.toString(), change: `+${stats.totalSubmissions}` },
  ] : [
    { label: 'Total Activities', value: '0', change: '0' },
    { label: 'Total Classes', value: '0', change: 'Pending' },
    { label: 'Avg Student Score', value: '0%', change: '0%' },
    { label: 'Activities Graded', value: '0', change: '0' },
  ];

  // Theme-aware colors
  const chartColors = {
    primary: 'var(--primary)',
    secondary: 'hsl(var(--secondary))',
    accent: 'hsl(var(--accent))',
    muted: 'hsl(var(--muted))',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444'
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444']; // Fallback colors, better to use CSS vars if possible, Recharts prefers hex.

  const customTooltipStyle = {
    backgroundColor: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: '10px',
    color: 'var(--foreground)',
    fontSize: '12px',
    fontWeight: '500',
    padding: '10px 14px',
    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'
  };

  if (!teacherData) return null;

  if (loading) {
    return (
      <div className="flex-1 p-6 lg:p-8 space-y-8 bg-background">
        {/* Banner Skeleton */}
        <div className="rounded-2xl p-6 bg-card border border-border shadow-sm">
          <div className="flex items-center gap-6">
            <Skeleton variant="rounded" width={80} height={80} sx={{ bgcolor: "var(--border)" }} />
            <div className="flex-1 space-y-4">
              <Skeleton variant="text" width="40%" height={40} sx={{ bgcolor: "var(--border)" }} />
              <Skeleton variant="rounded" width="30%" height={30} sx={{ bgcolor: "var(--border)" }} />
            </div>
          </div>
        </div>

        {/* Stats Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="rounded-2xl p-6 bg-card border border-border shadow-sm">
              <Skeleton variant="text" width="60%" height={24} sx={{ bgcolor: "var(--border)", mb: 2 }} />
              <Skeleton variant="text" width="40%" height={48} sx={{ bgcolor: "var(--border)" }} />
            </div>
          ))}
        </div>

        {/* Charts Skeleton */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {[1, 2].map((item) => (
            <div key={item} className="rounded-2xl p-8 bg-card border border-border shadow-sm">
              <Skeleton variant="text" width="40%" height={32} sx={{ bgcolor: "var(--border)", mb: 6 }} />
              <Skeleton variant="rounded" width="100%" height={300} sx={{ bgcolor: "var(--border)" }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 p-6 lg:p-8 bg-background">
        <div className="bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl shadow-sm p-8 flex flex-col items-center justify-center text-center">
          <AlertCircle size={48} className="mb-4" />
          <h2 className="text-2xl font-bold mb-2">Error Loading Reports</h2>
          <p className="font-medium mb-6">{error}</p>
          <button
            onClick={() => router.refresh()}
            className="bg-red-500 text-white rounded-xl px-6 py-3 font-semibold hover:bg-red-600 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 h-full w-full bg-background">
      <main className="flex-1 p-6 lg:p-10 relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 bg-card border border-border rounded-2xl shadow-sm p-8 relative overflow-hidden"
        >
          <div className="absolute right-0 top-0 w-64 h-64 bg-primary/5 rounded-bl-full pointer-events-none"></div>
          <div className="flex items-center gap-6 relative z-10">
            <div className="bg-primary/10 p-4 border border-primary/20 rounded-xl text-primary" >
              <BarChart3 size={40} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-2">Activity Reports</h2>
              <p className="text-sm font-semibold text-primary uppercase tracking-widest bg-primary/5 inline-block px-3 py-1 border border-primary/10 rounded-md">
                Track Your Activities & Student Performance
              </p>
            </div>
          </div>
        </motion.div>

        {/* Class Filter Dropdown Selector */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card border border-border rounded-2xl shadow-sm p-6" >
          <div>
            <label htmlFor="class-selector" className="text-sm font-semibold text-foreground/80 block mb-1">
              Filter by Class
            </label>
            <p className="text-xs font-medium text-foreground/50">
              Choose a specific class or view overall combined reports
            </p>
          </div>
          <div className="relative">
            <select
              id="class-selector"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full sm:w-72 bg-background border border-border rounded-xl shadow-sm p-3 pr-10 font-medium text-sm text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
            >
              <option value="all">Mix / All Classes</option>
              {classList.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name} ({cls.section || 'A'})
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-foreground/50 text-xs">
              ▼
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {teacherStats.map((stat, idx) => {
            const isPositive = stat.change.includes('+');
            const isNegative = stat.change.includes('-');
            const changeColor = isPositive ? 'text-green-500 bg-green-500/10' : isNegative ? 'text-red-500 bg-red-500/10' : 'text-foreground/50 bg-foreground/5';
            
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:border-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <p className="text-sm font-medium text-foreground/60">{stat.label}</p>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${changeColor}`}>
                    {stat.change}
                  </span>
                </div>
                <p className="text-3xl font-extrabold text-foreground">{stat.value}</p>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Activity Performance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card border border-border rounded-2xl shadow-sm p-6"
          >
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <Activity size={20} className="text-primary"/> Activity Performance
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={activities} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                <YAxis stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                <Tooltip contentStyle={customTooltipStyle} cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avg" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Avg Score %" />
                <Bar dataKey="submitted" fill="#10b981" radius={[4, 4, 0, 0]} name="Submitted" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Class/Student Performance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card border border-border rounded-2xl shadow-sm p-6"
          >
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <Users size={20} className="text-primary"/> {selectedClass === 'all' ? 'Class Performance' : 'Student Performance (Top 12)'}
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={classPerformance} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                <YAxis stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                <Tooltip contentStyle={customTooltipStyle} cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avg" fill="#8b5cf6" radius={[4, 4, 0, 0]} name={selectedClass === 'all' ? 'Average %' : 'Avg Score %'} />
                <Bar dataKey="students" fill="#f59e0b" radius={[4, 4, 0, 0]} name={selectedClass === 'all' ? 'Total Students' : 'Evaluations'} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Scoring Trend */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-card border border-border rounded-2xl shadow-sm p-6"
          >
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <TrendingUp size={20} className="text-primary"/> Scoring Trend
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={scoringTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="week" stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                <YAxis stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="avg" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Average Score %" />
                <Line type="monotone" dataKey="high" stroke="#10b981" strokeWidth={2} dot={false} name="Highest" />
                <Line type="monotone" dataKey="low" stroke="#ef4444" strokeWidth={2} dot={false} name="Lowest" />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Criteria Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-card border border-border rounded-2xl shadow-sm p-6"
          >
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <Award size={20} className="text-primary"/> Criteria Breakdown
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={criteriaBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name.substring(0, 5)}.. ${percentage}%`}
                  outerRadius={100}
                  innerRadius={60}
                  fill="#8884d8"
                  dataKey="value"
                  stroke="var(--card)"
                  strokeWidth={2}
                >
                  {criteriaBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={customTooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        </div>



        {/* Soft Skill Mastery & Insights Section */}
        {skillAnalytics.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.51 }}
              className="lg:col-span-2 bg-card border border-border rounded-2xl shadow-sm p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <div>
                  <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <BarChart3 size={20} className="text-primary"/> Soft Skill Mastery by Group
                  </h3>
                  <p className="text-xs text-foreground/50 mt-1">
                    Normalized average percentage across AI-grouped soft-skill criteria.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {strongestSkill && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-green-500/10 text-green-600">
                      Strongest: {strongestSkill.skill} ({strongestSkill.avgScore}%)
                    </span>
                  )}
                  {weakestSkill && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600">
                      Focus Area: {weakestSkill.skill} ({weakestSkill.avgScore}%)
                    </span>
                  )}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={skillAnalytics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="skill" stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="currentColor" className="text-foreground/50 text-xs" axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={customTooltipStyle} cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }} formatter={(val) => [`${val}%`, 'Avg Mastery']} />
                  <Bar dataKey="avgScore" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={56} name="Avg Mastery %" />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.51 }}
              className="bg-card border border-border rounded-2xl shadow-sm p-6 flex flex-col"
            >
              <h3 className="text-lg font-bold text-foreground mb-1 flex items-center gap-2">
                <Award size={20} className="text-primary"/> Skill Breakdown
              </h3>
              <p className="text-xs text-foreground/50 mb-4">Evaluated students & drift shifts per skill</p>
              <div className="space-y-3 overflow-y-auto max-h-[260px] pr-1">
                {skillAnalytics.map((item) => (
                  <div key={item.skill} className="p-3 rounded-xl border border-border bg-background/50">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-bold text-foreground truncate">{item.skill}</span>
                      <span className="text-sm font-extrabold font-mono text-primary">{item.avgScore}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-border overflow-hidden mb-2">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, item.avgScore)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-foreground/60">
                      <span>{item.studentsCount} students • {item.evaluations} evals</span>
                      <span className="flex items-center gap-2 font-mono font-bold">
                        {item.positiveDrifts > 0 && <span className="text-green-600">+{item.positiveDrifts}↑</span>}
                        {item.negativeDrifts > 0 && <span className="text-red-600">-{item.negativeDrifts}↓</span>}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {/* Performance Drift & Shifts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.52 }}
            className="lg:col-span-3 bg-card border border-border rounded-2xl shadow-sm p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <TrendingUp size={20} className="text-primary"/> Performance Drift & Learning Velocity
                  {driftAlerts.length > 0 && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                      {driftAlerts.length}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-foreground/50 mt-1">
                  Real-time alerts detecting significant positive (improvement) or negative (attention needed) shifts in student soft skills.
                </p>
              </div>
            </div>

            {driftAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-border rounded-xl bg-background/50">
                <p className="text-sm font-semibold text-foreground/50 italic">No significant performance drifts detected recently.</p>
                <p className="text-xs text-foreground/40 mt-1">Drifts are calculated automatically when new evaluations are logged.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[420px] overflow-y-auto pr-1">
                {driftAlerts.map((alert, idx) => {
                  const isPositive = alert.driftDirection === 'positive';
                  
                  return (
                    <motion.div
                      key={alert.id || idx}
                      whileHover={{ y: -3 }}
                      className={`border rounded-xl p-4 flex flex-col justify-between shadow-sm transition-all relative overflow-hidden ${
                        isPositive 
                          ? 'bg-green-500/5 border-green-500/20 hover:border-green-500/40' 
                          : 'bg-red-500/5 border-red-500/20 hover:border-red-500/40'
                      }`}
                    >
                      <div className={`absolute top-0 left-0 w-1.5 h-full ${isPositive ? 'bg-green-500' : 'bg-red-500'}`} />
                      
                      <div className="pl-2 flex-1">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            isPositive ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'
                          }`}>
                            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                            {isPositive ? 'Positive Drift' : 'Negative Drift'}
                          </span>
                          <span className={`text-sm font-extrabold font-mono ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                            {isPositive ? '+' : '-'}{Math.abs(alert.driftMagnitude)}%
                          </span>
                        </div>
                        
                        <h4 className="font-bold text-sm text-foreground truncate">{alert.studentName}</h4>
                        <p className="text-xs text-foreground/50 font-mono mt-0.5 truncate">{alert.rollNo} • {alert.className}</p>
                        
                        <div className="mt-4 pt-3 border-t border-border/50 flex flex-col gap-1">
                          <p className="text-[11px] text-foreground/60 truncate">
                            <span className="font-semibold text-foreground">Activity:</span> {alert.activityTitle}
                          </p>
                          <p className="text-[11px] text-foreground/60 truncate">
                            <span className="font-semibold text-foreground">Skill:</span> {alert.skillType.toUpperCase()}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>

        {/* Student Standings List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.58 }}
          className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden mb-8"
        >
          <div className="p-6 border-b border-border bg-card/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Users size={20} className="text-primary"/> Student Standings & Leaderboard
              </h3>
              <p className="text-xs text-foreground/50 mt-1">Complete performance rankings of all students across selected classes.</p>
            </div>
            
            {/* Search Input */}
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/45" size={16} />
              <input
                type="text"
                placeholder="Search name, roll no..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground placeholder:text-foreground/40 transition-colors"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-foreground/5 text-foreground/70 uppercase tracking-wider text-xs border-b border-border">
                  <th className="p-4 font-semibold text-center w-16">Rank</th>
                  <th className="p-4 font-semibold">Student Details</th>
                  <th className="p-4 font-semibold">Class</th>
                  <th className="p-4 font-semibold text-center">Submissions</th>
                  <th className="p-4 font-semibold text-right">Avg Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-foreground/50 font-medium">
                      {searchTerm ? 'No matching students found.' : 'No student evaluations found.'}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.slice(0, 10).map((stud, idx) => {
                    const originalRank = allStudents.findIndex(s => s.rollNo === stud.rollNo) + 1;
                    
                    let rankBadge = '';
                    if (originalRank === 1) rankBadge = 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20';
                    else if (originalRank === 2) rankBadge = 'bg-slate-300/20 text-slate-500 border-slate-300/30';
                    else if (originalRank === 3) rankBadge = 'bg-amber-600/10 text-amber-700 border-amber-600/20';
                    else rankBadge = 'bg-foreground/5 text-foreground/60 border-border';

                    return (
                      <tr key={stud.rollNo || idx} className="hover:bg-foreground/5 transition-colors">
                        <td className="p-4 text-center">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded border ${rankBadge}`}>
                            #{originalRank}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-foreground">{stud.name}</div>
                          <div className="text-xs text-foreground/50 font-mono mt-0.5">{stud.rollNo} • {stud.email}</div>
                        </td>
                        <td className="p-4 font-medium text-foreground/80">
                          {stud.className}
                        </td>
                        <td className="p-4 text-center font-medium text-foreground/75 font-mono">
                          {stud.submissionsCount} submission{stud.submissionsCount !== 1 ? 's' : ''}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <div className="w-24 bg-foreground/10 rounded-full h-1.5 hidden md:block overflow-hidden">
                              <div 
                                className="bg-primary h-1.5 rounded-full" 
                                style={{ width: `${Math.min(100, Math.max(0, stud.avg))}%` }}
                              />
                            </div>
                            <span className="font-bold text-primary font-mono text-sm">
                              {stud.avg}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          
          {filteredStudents.length > 10 && (
            <div className="p-4 border-t border-border bg-foreground/5 flex justify-center">
              <button
                onClick={() => setShowAllStandingsModal(true)}
                className="text-primary hover:text-primary/80 font-bold text-sm flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                View Full Leaderboard ({filteredStudents.length} Students) →
              </button>
            </div>
          )}
        </motion.div>

        {/* Detailed Activity Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden mb-8"
        >
          <div className="p-6 border-b border-border bg-card/50">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                Activity Details
            </h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-foreground/5 text-foreground/70 uppercase tracking-wider text-xs">
                  <th className="p-4 font-semibold">Activity</th>
                  <th className="p-4 font-semibold text-center">Avg %</th>
                  <th className="p-4 font-semibold text-center">Highest</th>
                  <th className="p-4 font-semibold text-center">Lowest</th>
                  <th className="p-4 font-semibold text-center">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {activities.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-foreground/50 font-medium">
                      No activities found. Create an activity and upload marks to see reports.
                    </td>
                  </tr>
                ) : (
                  activities.map((act, idx) => (
                    <tr key={act.id || idx} className="hover:bg-foreground/5 transition-colors">
                      <td className="p-4">
                        <div className="font-semibold text-foreground">{act.name}</div>
                        <div className="text-xs text-foreground/50 mt-1">{act.type} • Due {new Date(act.dueDate).toLocaleDateString()}</div>
                      </td>
                      <td className="p-4 text-center font-bold text-blue-500">
                        {act.avg}%
                      </td>
                      <td className="p-4 text-center font-semibold text-green-500">
                        {act.highest}%
                      </td>
                      <td className="p-4 text-center font-semibold text-red-500">
                        {act.lowest}%
                      </td>
                      <td className="p-4 text-center font-medium text-foreground">
                        {act.submitted}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Full Leaderboard Modal */}
        <AnimatePresence>
          {showAllStandingsModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setShowAllStandingsModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-card border border-border rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="p-6 border-b border-border flex items-center justify-between bg-card shrink-0">
                  <div>
                    <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                      <Users className="text-primary" size={24} /> Complete Student Leaderboard
                    </h3>
                    <p className="text-xs text-foreground/50 mt-1">Full ranking of all {filteredStudents.length} students across selected classes.</p>
                  </div>
                  <button
                    onClick={() => setShowAllStandingsModal(false)}
                    className="p-1.5 hover:bg-foreground/5 rounded-lg text-foreground/60 transition-colors cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Modal Table Body */}
                <div className="overflow-y-auto flex-1">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="sticky top-0 bg-card z-10">
                      <tr className="bg-foreground/5 text-foreground/70 uppercase tracking-wider text-xs border-b border-border">
                        <th className="p-4 font-semibold text-center w-16">Rank</th>
                        <th className="p-4 font-semibold">Student Details</th>
                        <th className="p-4 font-semibold">Class</th>
                        <th className="p-4 font-semibold text-center">Submissions</th>
                        <th className="p-4 font-semibold text-right">Avg Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {filteredStudents.map((stud, idx) => {
                        const originalRank = allStudents.findIndex(s => s.rollNo === stud.rollNo) + 1;
                        
                        let rankBadge = '';
                        if (originalRank === 1) rankBadge = 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20';
                        else if (originalRank === 2) rankBadge = 'bg-slate-300/20 text-slate-500 border-slate-300/30';
                        else if (originalRank === 3) rankBadge = 'bg-amber-600/10 text-amber-700 border-amber-600/20';
                        else rankBadge = 'bg-foreground/5 text-foreground/60 border-border';

                        return (
                          <tr key={stud.rollNo || idx} className="hover:bg-foreground/5 transition-colors">
                            <td className="p-4 text-center">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded border ${rankBadge}`}>
                                #{originalRank}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="font-semibold text-foreground">{stud.name}</div>
                              <div className="text-xs text-foreground/50 font-mono mt-0.5">{stud.rollNo} • {stud.email}</div>
                            </td>
                            <td className="p-4 font-medium text-foreground/80">
                              {stud.className}
                            </td>
                            <td className="p-4 text-center font-medium text-foreground/75 font-mono">
                              {stud.submissionsCount} submission{stud.submissionsCount !== 1 ? 's' : ''}
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-3">
                                <div className="w-24 bg-foreground/10 rounded-full h-1.5 hidden md:block overflow-hidden">
                                  <div 
                                    className="bg-primary h-1.5 rounded-full" 
                                    style={{ width: `${Math.min(100, Math.max(0, stud.avg))}%` }}
                                  />
                                </div>
                                <span className="font-bold text-primary font-mono text-sm">
                                  {stud.avg}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default TeacherReports;
