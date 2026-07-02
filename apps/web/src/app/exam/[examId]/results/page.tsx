"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { answersApi, examsApi, answersApi as feedbackApi } from "@/lib/api/client";
import type { ExamResult, Exam, AnswerResult } from "@/lib/types";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Star,
  Trophy,
  XCircle,
} from "lucide-react";

export default function ExamResultsPage() {
  const { examId } = useParams<{ examId: string }>();
  const [result, setResult] = useState<ExamResult | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedAnswers, setExpandedAnswers] = useState<Set<string>>(new Set());
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<Set<string>>(new Set());

  useEffect(() => {
    Promise.all([
      answersApi.getResults(examId),
      examsApi.get(examId),
    ]).then(([r, e]) => {
      setResult(r);
      setExam(e);
    }).finally(() => setLoading(false));
  }, [examId]);

  function toggleAnswer(questionId: string) {
    setExpandedAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  async function submitFeedback(
    questionId: string,
    difficulty: number,
    clarity: number
  ) {
    try {
      await feedbackApi.submitFeedback(questionId, {
        difficulty_rating: difficulty,
        clarity_rating: clarity,
      });
      setFeedbackSubmitted((prev) => new Set(prev).add(questionId));
    } catch {
      // silent fail for feedback
    }
  }

  function formatTime(secs: number | null) {
    if (!secs) return "—";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Results not found.
      </div>
    );
  }

  const score = result.score_percentage;
  const scoreColor =
    score >= 80 ? "text-green-600" : score >= 60 ? "text-yellow-600" : "text-red-500";
  const scoreBg =
    score >= 80 ? "bg-green-50 border-green-200" : score >= 60 ? "bg-yellow-50 border-yellow-200" : "bg-red-50 border-red-200";

  // Map question_id → question data from exam
  const questionMap = new Map(exam?.questions.map((q) => [q.id, q]) ?? []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link href="/dashboard" className="text-gray-400 hover:text-gray-600">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Brain className="w-5 h-5 text-blue-600" />
          <span className="font-semibold text-gray-900">Exam Results</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Score card */}
        <div className={`rounded-2xl border-2 p-6 ${scoreBg}`}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Trophy className={`w-6 h-6 ${scoreColor}`} />
                <span className="font-semibold text-gray-700">Your Score</span>
              </div>
              <div className={`text-5xl font-bold ${scoreColor}`}>
                {score.toFixed(1)}%
              </div>
              <p className="text-gray-500 text-sm mt-1">
                {result.correct_answers} / {result.total_questions} correct
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-white bg-opacity-70 rounded-xl p-3">
                <div className="text-xl font-bold text-gray-900">{result.correct_answers}</div>
                <div className="text-xs text-gray-500 mt-0.5">Correct</div>
              </div>
              <div className="bg-white bg-opacity-70 rounded-xl p-3">
                <div className="text-xl font-bold text-gray-900">
                  {result.total_questions - result.correct_answers}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">Incorrect</div>
              </div>
              <div className="bg-white bg-opacity-70 rounded-xl p-3 col-span-2">
                <div className="flex items-center justify-center gap-1.5 text-gray-700">
                  <Clock className="w-4 h-4" />
                  <span className="font-semibold">{formatTime(result.time_taken_seconds)}</span>
                </div>
                <div className="text-xs text-gray-500 mt-0.5">Total time</div>
              </div>
            </div>
          </div>
        </div>

        {/* Answer review */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600" />
            Answer Review
          </h2>
          <div className="space-y-3">
            {result.answers.map((answer, idx) => {
              const q = questionMap.get(answer.question_id);
              const isExpanded = expandedAnswers.has(answer.question_id);
              const hasFeedback = feedbackSubmitted.has(answer.question_id);

              return (
                <div
                  key={answer.question_id}
                  className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
                    answer.is_correct ? "border-green-100" : "border-red-100"
                  }`}
                >
                  <button
                    onClick={() => toggleAnswer(answer.question_id)}
                    className="w-full p-4 text-left"
                  >
                    <div className="flex items-start gap-3">
                      {answer.is_correct ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs text-gray-400">Q{idx + 1}</span>
                          {q && (
                            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                              q.type === "mcq" ? "bg-blue-100 text-blue-700"
                              : q.type === "short" ? "bg-purple-100 text-purple-700"
                              : q.type === "application" ? "bg-green-100 text-green-700"
                              : "bg-orange-100 text-orange-700"
                            }`}>
                              {q.type}
                            </span>
                          )}
                          {answer.time_taken_seconds && (
                            <span className="text-xs text-gray-400 ml-auto flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(answer.time_taken_seconds)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-800 line-clamp-2">
                          {q?.question_text}
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0 mt-1" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0 mt-1" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-3 border-t border-gray-50">
                      {/* Your answer */}
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">Your answer</p>
                        <p className={`text-sm p-2.5 rounded-lg ${
                          answer.is_correct
                            ? "bg-green-50 text-green-800"
                            : "bg-red-50 text-red-800"
                        }`}>
                          {answer.selected_answer ?? "(no answer)"}
                        </p>
                      </div>

                      {/* Correct answer */}
                      {!answer.is_correct && (
                        <div>
                          <p className="text-xs font-medium text-gray-500 mb-1">Correct answer</p>
                          <p className="text-sm p-2.5 rounded-lg bg-green-50 text-green-800">
                            {answer.correct_answer}
                          </p>
                        </div>
                      )}

                      {/* Explanation */}
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">Explanation</p>
                        <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-2.5 rounded-lg">
                          {answer.explanation}
                        </p>
                      </div>

                      {/* Feedback (Phase 2 data collection) */}
                      {!hasFeedback ? (
                        <div className="pt-1">
                          <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1.5">
                            <Star className="w-3 h-3 text-yellow-500" />
                            Rate this question (helps improve future exams)
                          </p>
                          <div className="flex gap-3 text-xs text-gray-600">
                            <span>Difficulty:</span>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                onClick={() => submitFeedback(answer.question_id, n, 3)}
                                className="w-6 h-6 rounded border border-gray-200 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors text-gray-600"
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-green-600 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3" />
                          Feedback submitted
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>
          <Link
            href="/review"
            className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700"
          >
            <BookOpen className="w-4 h-4" />
            View all results
          </Link>
        </div>
      </main>
    </div>
  );
}
