"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { analyticsApi, studyPlansApi } from "@/lib/api/client";
import type { Analytics, StudyPlanListItem } from "@/lib/types";
import {
  BookOpen,
  Brain,
  CheckSquare,
  ChevronRight,
  LogOut,
  Plus,
  Target,
  TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [plans, setPlans] = useState<StudyPlanListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      try {
        const [analyticsData, plansData] = await Promise.all([
          analyticsApi.get(),
          studyPlansApi.list(),
        ]);
        setAnalytics(analyticsData);
        setPlans(plansData.slice(0, 3));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-6 h-6 text-blue-600" />
            <span className="font-bold text-gray-900">StudyMate</span>
          </div>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            <Link href="/dashboard" className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-medium">
              Dashboard
            </Link>
            <Link href="/study-plans" className="px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100">
              Study Plans
            </Link>
            <Link href="/review" className="px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100">
              Review
            </Link>
          </nav>
          <button
            onClick={signOut}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Stats Row */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Study Plans", value: analytics.plan_count, icon: BookOpen, color: "blue" },
              { label: "Exams Taken", value: analytics.exam_count, icon: Brain, color: "purple" },
              { label: "Avg Score", value: `${analytics.avg_score}%`, icon: TrendingUp, color: "green" },
              {
                label: "Items Done",
                value: `${analytics.completed_items}/${analytics.total_checklist_items}`,
                icon: Target,
                color: "orange",
              },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className={`inline-flex items-center justify-center w-9 h-9 rounded-lg bg-${color}-50 mb-2`}>
                  <Icon className={`w-5 h-5 text-${color}-600`} />
                </div>
                <div className="text-2xl font-bold text-gray-900">{value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {/* Growth Comparison */}
          {analytics && (
            <section>
              <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                Growth
              </h2>
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Overall completion</span>
                  <span className="font-semibold text-gray-900">{analytics.overall_completion_rate}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{ width: `${analytics.overall_completion_rate}%` }}
                  />
                </div>
                {analytics.day_over_day !== null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Day-over-Day</span>
                    <span className={`font-medium ${analytics.day_over_day >= 0 ? "text-green-600" : "text-red-500"}`}>
                      {analytics.day_over_day >= 0 ? "+" : ""}{analytics.day_over_day}%
                    </span>
                  </div>
                )}
                {analytics.month_over_month !== null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Month-over-Month</span>
                    <span className={`font-medium ${analytics.month_over_month >= 0 ? "text-green-600" : "text-red-500"}`}>
                      {analytics.month_over_month >= 0 ? "+" : ""}{analytics.month_over_month}%
                    </span>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Recent Plans */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                Study Plans
              </h2>
              <Link href="/study-plans" className="text-xs text-blue-600 hover:text-blue-700 font-medium">
                View all
              </Link>
            </div>
            {plans.length === 0 ? (
              <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm text-center">
                <p className="text-gray-500 text-sm mb-3">No study plans yet.</p>
                <Link
                  href="/study-plans/new"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg font-medium hover:bg-blue-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create your first plan
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {plans.map((plan) => (
                  <Link
                    key={plan.id}
                    href={`/study-plans/${plan.id}`}
                    className="block bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:border-blue-200 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{plan.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{plan.subject}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                        <div
                          className="bg-blue-500 h-1.5 rounded-full"
                          style={{
                            width: plan.checklist_count
                              ? `${(plan.completed_count / plan.checklist_count) * 100}%`
                              : "0%",
                          }}
                        />
                      </div>
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <CheckSquare className="w-3 h-3" />
                        {plan.completed_count}/{plan.checklist_count}
                      </span>
                    </div>
                  </Link>
                ))}
                <Link
                  href="/study-plans/new"
                  className="flex items-center justify-center gap-1.5 w-full p-3 border-2 border-dashed border-gray-200 rounded-xl text-sm text-gray-500 hover:border-blue-300 hover:text-blue-600 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  New plan
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Recent Activity */}
        {analytics && analytics.recent_activity.length > 0 && (
          <section>
            <h2 className="font-semibold text-gray-900 mb-3">Last 7 Days</h2>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-end gap-2 h-20">
                {analytics.recent_activity.map((day) => (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full bg-gray-100 rounded-sm relative" style={{ height: "60px" }}>
                      <div
                        className="absolute bottom-0 w-full bg-blue-400 rounded-sm transition-all"
                        style={{ height: `${day.completion_rate}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(day.date).toLocaleDateString("en", { weekday: "narrow" })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
