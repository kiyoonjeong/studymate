"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { studyPlansApi } from "@/lib/api/client";
import type { StudyPlanListItem } from "@/lib/types";
import { BookOpen, Brain, CheckSquare, ChevronRight, Plus, Tag, Trash2 } from "lucide-react";

export default function StudyPlansPage() {
  const [plans, setPlans] = useState<StudyPlanListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    studyPlansApi.list().then(setPlans).finally(() => setLoading(false));
  }, []);

  async function deletePlan(id: string) {
    if (!confirm("Delete this study plan? This cannot be undone.")) return;
    setDeleting(id);
    try {
      await studyPlansApi.delete(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setDeleting(null);
    }
  }

  const difficultyColors: Record<string, string> = {
    easy: "bg-green-100 text-green-700",
    medium: "bg-yellow-100 text-yellow-700",
    hard: "bg-red-100 text-red-700",
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-6 h-6 text-blue-600" />
            <span className="font-bold text-gray-900">StudyMate</span>
          </div>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            <Link href="/dashboard" className="px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100">Dashboard</Link>
            <Link href="/study-plans" className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-medium">Study Plans</Link>
            <Link href="/review" className="px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100">Review</Link>
          </nav>
          <Link
            href="/study-plans/new"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg font-medium hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" />
            New Plan
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Study Plans</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Manage your study plans, checklists, and track progress.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No study plans yet</h2>
            <p className="text-gray-500 mb-6 text-sm">Create your first study plan to get started.</p>
            <Link
              href="/study-plans/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Create Study Plan
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {plans.map((plan) => {
              const progressPct = plan.checklist_count
                ? Math.round((plan.completed_count / plan.checklist_count) * 100)
                : 0;

              return (
                <div key={plan.id} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
                  <Link href={`/study-plans/${plan.id}`} className="block p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-gray-900">{plan.title}</h3>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColors[plan.difficulty]}`}>
                            {plan.difficulty}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-0.5">{plan.subject}</p>

                        {plan.keywords.length > 0 && (
                          <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                            <Tag className="w-3 h-3 text-gray-400" />
                            {plan.keywords.map((kw) => (
                              <span key={kw} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                {kw}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <CheckSquare className="w-3 h-3" />
                            {plan.checklist_count} items
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                        <div
                          className="bg-blue-500 h-1.5 rounded-full transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500 whitespace-nowrap">
                        {plan.completed_count}/{plan.checklist_count} done
                      </span>
                    </div>
                  </Link>

                  <div className="px-5 pb-4 flex items-center border-t border-gray-50 pt-3">
                    <button
                      onClick={() => deletePlan(plan.id)}
                      disabled={deleting === plan.id}
                      className="ml-auto text-xs text-red-400 hover:text-red-600 flex items-center gap-1 disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      {deleting === plan.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
