"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Brain, Calendar, CheckCircle2, Clock, TrendingUp, XCircle } from "lucide-react";
import { format } from "date-fns";

interface ExamSummary {
  id: string;
  exam_id: string;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  time_taken_seconds: number | null;
  completed_at: string;
}

export default function ReviewPage() {
  const [results, setResults] = useState<ExamSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from("exam_results")
        .select("*")
        .order("completed_at", { ascending: false });

      setResults(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  function formatTime(secs: number | null) {
    if (!secs) return "—";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  const avgScore =
    results.length > 0
      ? results.reduce((acc, r) => acc + r.score_percentage, 0) / results.length
      : 0;

  const totalCorrect = results.reduce((acc, r) => acc + r.correct_answers, 0);
  const totalQuestions = results.reduce((acc, r) => acc + r.total_questions, 0);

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
            <Link href="/study-plans" className="px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100">Study Plans</Link>
            <Link href="/review" className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-medium">Review</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Learning Review</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Track your progress and review past exam results.
          </p>
        </div>

        {/* Summary stats */}
        {results.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Exams taken", value: results.length, icon: Brain, color: "blue" },
              { label: "Avg score", value: `${avgScore.toFixed(1)}%`, icon: TrendingUp, color: "green" },
              { label: "Total correct", value: totalCorrect, icon: CheckCircle2, color: "purple" },
              { label: "Total questions", value: totalQuestions, icon: Calendar, color: "orange" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="text-2xl font-bold text-gray-900">{value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100 shadow-sm">
            <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No exams yet</h2>
            <p className="text-gray-500 text-sm mb-6">
              Take your first exam to start tracking your progress.
            </p>
            <Link
              href="/study-plans"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700"
            >
              Browse study plans
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((result) => {
              const score = result.score_percentage;
              const scoreColor =
                score >= 80 ? "text-green-600" : score >= 60 ? "text-yellow-600" : "text-red-500";
              const scoreBg =
                score >= 80 ? "bg-green-50" : score >= 60 ? "bg-yellow-50" : "bg-red-50";

              return (
                <Link
                  key={result.id}
                  href={`/exam/${result.exam_id}/results`}
                  className="block bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all p-5"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${scoreBg}`}>
                        <span className={`text-lg font-bold ${scoreColor}`}>
                          {Math.round(score)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">
                          {result.correct_answers}/{result.total_questions} correct
                        </p>
                        <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(result.completed_at), "MMM d, yyyy")}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatTime(result.time_taken_seconds)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Mini accuracy bar */}
                      <div className="hidden md:flex items-center gap-1 text-xs text-gray-500">
                        <span className="text-green-600 flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" />
                          {result.correct_answers}
                        </span>
                        <span>/</span>
                        <span className="text-red-400 flex items-center gap-0.5">
                          <XCircle className="w-3 h-3" />
                          {result.total_questions - result.correct_answers}
                        </span>
                      </div>
                      <div className={`text-sm font-bold ${scoreColor}`}>
                        {score.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
