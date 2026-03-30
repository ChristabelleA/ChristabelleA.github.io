import { useState } from 'react';
import quizData from './quiz.json';

type Option = {
  label: string;
  text: string;
  is_correct: boolean;
  explanation: string;
};

type Question = {
  id: number;
  question: string;
  options: Option[];
  answer: string;
};

export default function App() {
  const [started, setStarted] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);

  const questions: Question[] = quizData.questions;
  const currentQuestion = questions[currentQuestionIdx];

  const handleStart = () => {
    setStarted(true);
  };

  const handleOptionSelect = (optLabel: string) => {
    if (!isAnswerSubmitted) {
      setSelectedOption(optLabel);
    }
  };

  const handleSubmit = () => {
    if (!selectedOption) return;
    
    setIsAnswerSubmitted(true);
    if (selectedOption === currentQuestion.answer) {
      setScore(s => s + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIdx < questions.length - 1) {
      setCurrentQuestionIdx(idx => idx + 1);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
    } else {
      setShowResults(true);
    }
  };

  const restartQuiz = () => {
    setStarted(false);
    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setIsAnswerSubmitted(false);
    setScore(0);
    setShowResults(false);
  };

  const progressPercentage = (currentQuestionIdx / questions.length) * 100;

  if (!started) {
    return (
      <div className="app-container">
        <div className="glass-panel" style={{ textAlign: 'center' }}>
          <div className="q-badge">Practice Exam</div>
          <h1>{quizData.title}</h1>
          <p style={{ marginTop: '1rem', marginBottom: '2rem' }}>{quizData.instructions}</p>
          <div className="actions" style={{ justifyContent: 'center', borderTop: 'none' }}>
            <button className="primary-btn" onClick={handleStart}>
              Start Quiz
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showResults) {
    return (
      <div className="app-container">
        <div className="glass-panel results-container">
          <div className="q-badge">Quiz Completed</div>
          <h2>Your Results</h2>
          <div className="score-circle">
            <div className="score-number">{score}/{questions.length}</div>
            <div className="score-text">Score</div>
          </div>
          <div className="results-summary">
            <div className="summary-item">
              <span>Total Questions</span>
              <strong>{questions.length}</strong>
            </div>
            <div className="summary-item">
              <span>Correct Answers</span>
              <strong style={{ color: 'var(--success)' }}>{score}</strong>
            </div>
            <div className="summary-item">
              <span>Accuracy</span>
              <strong>{Math.round((score / questions.length) * 100)}%</strong>
            </div>
          </div>
          <div className="actions" style={{ justifyContent: 'center', width: '100%' }}>
            <button className="primary-btn" onClick={restartQuiz}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedOptionData = currentQuestion.options.find(o => o.label === selectedOption);

  return (
    <div className="app-container">
      <div className="glass-panel">
        <div className="quiz-header">
          <div className="q-badge">Question {currentQuestionIdx + 1} of {questions.length}</div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${progressPercentage}%` }}></div>
          </div>
          <h2 style={{ textAlign: 'left', marginBottom: '0' }}>{currentQuestion.question}</h2>
        </div>

        <div className="options-grid">
          {currentQuestion.options.map((opt, index) => {
            const isSelected = selectedOption === opt.label;
            const isCorrectAnswer = opt.label === currentQuestion.answer;
            
            let btnClass = 'option-btn';
            
            if (isAnswerSubmitted) {
              if (isCorrectAnswer) btnClass += ' correct';
              else if (isSelected && !isCorrectAnswer) btnClass += ' incorrect';
            } else if (isSelected) {
              btnClass += ' selected';
            }

            return (
              <button
                key={index}
                className={btnClass}
                onClick={() => handleOptionSelect(opt.label)}
                disabled={isAnswerSubmitted}
              >
                <span className="option-letter">{opt.label}</span>
                <span style={{ flex: 1, textAlign: 'left' }}>{opt.text}</span>
                {isAnswerSubmitted && isCorrectAnswer && (
                  <svg style={{ marginLeft: 'auto' }} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                )}
                {isAnswerSubmitted && isSelected && !isCorrectAnswer && (
                  <svg style={{ marginLeft: 'auto' }} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                )}
              </button>
            );
          })}
        </div>

        {isAnswerSubmitted && selectedOptionData && (
          <div className={`feedback-box ${selectedOption === currentQuestion.answer ? 'correct' : 'incorrect'}`}>
            <div className="feedback-title">
              {selectedOption === currentQuestion.answer ? (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Correct!
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  Incorrect. The correct answer is {currentQuestion.answer}.
                </>
              )}
            </div>
            <div className="explanation-text" style={{ marginTop: '0.5rem' }}>
              <strong>Feedback on your choice:</strong> {selectedOptionData.explanation}
            </div>
            {selectedOption !== currentQuestion.answer && (
              <div className="explanation-text" style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--glass-border)' }}>
                <strong>Correct Answer Explanation:</strong> {currentQuestion.options.find(o => o.label === currentQuestion.answer)?.explanation}
              </div>
            )}
          </div>
        )}

        <div className="actions">
          {!isAnswerSubmitted ? (
            <button className="primary-btn" onClick={handleSubmit} disabled={!selectedOption}>
              Submit Answer
            </button>
          ) : (
            <button className="primary-btn" onClick={handleNext}>
              {currentQuestionIdx === questions.length - 1 ? 'Show Results' : 'Next Question'}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
