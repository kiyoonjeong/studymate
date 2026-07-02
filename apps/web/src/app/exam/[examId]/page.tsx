"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { examsApi, answersApi } from "@/lib/api/client";
import type { Exam, AnswerSubmit, Question } from "@/lib/types";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
} from "lucide-react";

export default function ExamPage() {
  const { examId } = useParams<{ examId: string }>();
  const router = useRouter();

  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerSubmit>>({});
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    examsApi.get(examId).then(setExam).finally(() => setLoading(false));
  }, [examId]);

  // Total elapsed timer
  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    setQuestionStartTime(Date.now());
  }, [currentIndex]);

  function formatTime(secs: number) {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function answerQuestion(question: Question, value: string, choiceId?: string) {
    setAnswers((prev) => ({
      ...prev,
      [question.id]: {
        question_id: question.id,
        selected_answer: choiceId ? undefined : value,
        selected_choice_id: choiceId,
        time_taken_seconds: Math.round((Date.now() - questionStartTime) / 1000),
      },
    }));
  }

  function goTo(idx: number) {
    // Save time for current question if not answered yet
    if (exam?.questions[currentIndex]) {
      const q = exam.questions[currentIndex];
      if (!answers[q.id]) {
        // don't force answer, just record time
      }
    }
    setCurrentIndex(idx);
  }

  async function handleSubmit() {
    if (!exam) return;
    const unanswered = exam.questions.filter((q) => !answers[q.id]).length;
    if (unanswered > 0) {
      if (!confirm(`${unanswered} question(s) unanswered. Submit anyway?`)) return;
    }

    setSubmitting(true);
    try {
      const submitData = Object.values(answers);
      await answersApi.submit(examId, { answers: submitData });
      router.push(`/exam/${examId}/results`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!exam || exam.questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Exam not found or has no questions.
      </div>
    );
  }

  const question = exam.questions[currentIndex];
  const answered = answers[question.id];
  const totalAnswered = Object.keys(answers).length;
  const progress = (totalAnswered / exam.questions.length) * 100;

  const typeLabel: Record<string, string> = {
    mcq: "Multiple Choice",
    short: "Short Answer",
    essay: "Essay",
    application: "Application",
  };

  const typeColors: Record<string, string> = {
    mcq: "bg-blue-100 text-blue-700",
    short: "bg-purple-100 text-purple-700",
    essay: "bg-orange-100 text-orange-700",
    application: "bg-green-100 text-green-700",
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Brain className="w-5 h-5 text-blue-600" />
            <span className="font-semibold text-gray-900">Exam</span>
            <span className="text-xs text-gray-400">{exam.difficulty} · {exam.questions.length} questions</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              {formatTime(elapsed)}
            </span>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Submit
            </button>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-1 bg-blue-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-[1fr_200px] gap-6">
          {/* Question card */}
          <div className="space-y-4">
            {/* Question header */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">
                Question {currentIndex + 1} of {exam.questions.length}
              </span>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[question.type]}`}>
                  {typeLabel[question.type]}
                </span>
                <span className="text-xs text-gray-400">{question.difficulty_level}</span>
              </div>
            </div>

            {/* Question text */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <p className="text-gray-900 leading-relaxed">{question.question_text}</p>
            </div>

            {/* MCQ choices */}
            {question.type === "mcq" && (
              <div className="space-y-2">
                {question.choices.map((choice) => {
                  const isSelected = answered?.selected_choice_id === choice.id;
                  return (
                    <button
                      key={choice.id}
                      onClick={() => answerQuestion(question, choice.choice_text, choice.id)}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? "border-blue-500 bg-blue-50 text-blue-900"
                          : "border-gray-100 bg-white hover:border-blue-200 hover:bg-blue-50/30 text-gray-700"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                            isSelected ? "border-blue-500 bg-blue-500" : "border-gray-300"
                          }`}
                        >
                          {isSelected && (
                            <div className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </div>
                        <span className="text-sm">{choice.choice_text}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Short / essay / application text input */}
            {(question.type === "short" || question.type === "essay" || question.type === "application") && (
              <div>
                <textarea
                  rows={question.type === "essay" ? 8 : 4}
                  placeholder={
                    question.type === "short"
                      ? "Write your answer in 2-4 sentences..."
                      : question.type === "application"
                      ? "Explain your approach and reasoning..."
                      : "Write a detailed response..."
                  }
                  value={answered?.selected_answer ?? ""}
                  onChange={(e) => answerQuestion(question, e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-white"
                />
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => goTo(currentIndex - 1)}
                disabled={currentIndex === 0}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>

              {currentIndex < exam.questions.length - 1 ? (
                <button
                  onClick={() => goTo(currentIndex + 1)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg font-medium hover:bg-blue-700"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white text-sm rounded-lg font-medium hover:bg-green-700 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Finish Exam
                </button>
              )}
            </div>
          </div>

          {/* Question navigator sidebar */}
          <div className="hidden md:block">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sticky top-20">
              <p className="text-xs font-medium text-gray-500 mb-3 uppercase tracking-wide">
                Questions
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {exam.questions.map((q, i) => {
                  const isAnswered = !!answers[q.id];
                  const isCurrent = i === currentIndex;
                  return (
                    <button
                      key={q.id}
                      onClick={() => goTo(i)}
                      className={`w-8 h-8 text-xs font-medium rounded-lg transition-all ${
                        isCurrent
                          ? "bg-blue-600 text-white"
                          : isAnswered
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-green-100" />
                  Answered ({totalAnswered})
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-gray-100" />
                  Remaining ({exam.questions.length - totalAnswered})
                </div>
              </div>
              {totalAnswered < exam.questions.length && (
                <div className="mt-3 flex items-start gap-1.5 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  {exam.questions.length - totalAnswered} unanswered
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
