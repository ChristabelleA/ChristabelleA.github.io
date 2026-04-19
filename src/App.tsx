import { useState } from 'react';
const quizModules = import.meta.glob('./data/*.json', { eager: true });

type OptionV2 = {
  label: string;
  text: string;
  is_correct: boolean;
  explanation: string;
};

type Question = {
  id: number;
  question: string;
  options?: any[]; // string[] for V1/V3, OptionV2[] for V2
  answer?: string;
  correct_index?: number; // V3
  explanation?: string; // V1/V3/free_text
  bs_ref?: string; // V3
  bs7671_ref?: string; // free text 40q
  diagram_description?: string;
};

type Quiz = {
  id: string;
  name: string;
  title: string;
  instructions: string;
  questions: Question[];
  type: 'mc_v1' | 'mc_v2' | 'mc_v3' | 'free_text';
};

const ALL_QUIZZES: Quiz[] = [];

for (const path in quizModules) {
  const data = (quizModules[path] as any).default || quizModules[path];
  
  const fileName = path.split('/').pop()?.replace('.json', '') || 'quiz';
  
  // Auto-detect quiz format
  let type: 'mc_v1' | 'mc_v2' | 'mc_v3' | 'free_text' = 'free_text';
  if (data.questions && data.questions.length > 0) {
    const firstQ = data.questions[0];
    const quizType = data.type;
    if (quizType) {
      type = quizType;
    }
    if (!quizType && firstQ.options && Array.isArray(firstQ.options) && firstQ.options.length > 0) {
      if (typeof firstQ.options[0] === 'string') {
        type = firstQ.correct_index !== undefined ? 'mc_v3' : 'mc_v1';
      } else if (typeof firstQ.options[0] === 'object') {
        type = 'mc_v2';
      }
    }
  }

  ALL_QUIZZES.push({
    id: fileName,
    name: data.title ? data.title: (data.quiz ? data.quiz : fileName.replace(/_/g, ' ')),
    title: data.title || data.quiz || 'Practice Exam',
    instructions: data.instructions || 'Review the questions carefully, submit your response, and check official answers.',
    questions: data.questions || [],
    type: type
  });
}


export default function App() {
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [started, setStarted] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  // States for MC Quizzes
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  // States for Free Text Quizzes
  const [freeTextAnswer, setFreeTextAnswer] = useState<string>('');
  // Shared States
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);

  // Group quizzes by the first part of their name (split by '-')
  const groupedQuizzes: { [group: string]: Quiz[] } = {};
  ALL_QUIZZES.forEach(quiz => {
    const groupKey = (quiz.title.includes(' - ') ? quiz.title.split(' - ')[0] : quiz.title.split('_')[0] || 'Other').replace(/_/g, ' ');
    if (!groupedQuizzes[groupKey]) groupedQuizzes[groupKey] = [];
    groupedQuizzes[groupKey].push(quiz);
  });
  const groupKeys = Object.keys(groupedQuizzes).sort();
  // Collapsible state for each group (all collapsed by default)
  const [collapsedGroups, setCollapsedGroups] = useState<{ [group: string]: boolean }>(
    () => Object.fromEntries(groupKeys.map(g => [g, true]))
  );
  const toggleGroup = (group: string) => {
    setCollapsedGroups(prev => ({ ...prev, [group]: !prev[group] }));
  };
  // Double click handler for quiz
  const handleQuizDoubleClick = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setTimeout(() => handleStart(), 0);
  };

  // Helper to reset quiz state
  const resetQuizState = () => {
    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setFreeTextAnswer('');
    setIsAnswerSubmitted(false);
    setScore(0);
    setShowResults(false);
  };

  const handleSelectQuiz = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
  };

  const handleStart = () => {
    if (!selectedQuiz) return;
    resetQuizState();
    setStarted(true);
  };

  const handleBackToMenu = () => {
    setStarted(false);
    setSelectedQuiz(null);
    resetQuizState();
  };

  if (!started || !selectedQuiz) {
    return (
      <div className="app-container">
        <div className="glass-panel" style={{ textAlign: 'center' }}>
          <div className="q-badge">Select a Quiz</div>
          <h1 style={{ marginBottom: '2rem' }}>Practice Exams</h1>
          <div style={{ width: '100%', textAlign: 'left' }}>
            {groupKeys.map(group => (
              <div key={group} style={{ marginBottom: '2.5rem' }}>
                <h2
                  style={{
                    fontSize: '1.2rem',
                    color: 'var(--primary)',
                    margin: '1.5rem 0 1rem 0',
                    borderBottom: '1px solid var(--glass-border)',
                    paddingBottom: '0.25rem',
                    cursor: 'pointer',
                    userSelect: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                  onClick={() => toggleGroup(group)}
                >
                  <span style={{ fontSize: '1.3em', transition: 'transform 0.2s', display: 'inline-block' }}>
                    {collapsedGroups[group] ? '▶' : '▼'}
                  </span>
                  {group.replace(/\b\w/g, c => c.toUpperCase())}
                </h2>
                {!collapsedGroups[group] && (
                  <div className="options-grid">
                    {groupedQuizzes[group].map(quiz => (
                      <button
                        key={quiz.id}
                        className={`option-btn ${selectedQuiz?.id === quiz.id ? 'selected' : ''}`}
                        onClick={() => handleSelectQuiz(quiz)}
                        onDoubleClick={() => handleQuizDoubleClick(quiz)}
                        title="Double click to start"
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <strong style={{ fontSize: '1.1rem', color: 'var(--text-main)' }}>{quiz.name}</strong>
                          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{quiz.questions.length} questions &bull; {quiz.type === 'free_text' ? 'Self Graded' : 'Multiple Choice'}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="actions" style={{ justifyContent: 'center', marginTop: '2rem' }}>
            <button className="primary-btn" onClick={handleStart} disabled={!selectedQuiz}>
              Start Quiz
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = selectedQuiz.questions[currentQuestionIdx];
  const progressPercentage = (currentQuestionIdx / selectedQuiz.questions.length) * 100;

  // Next/Results logic
  const handleNext = () => {
    if (currentQuestionIdx < selectedQuiz.questions.length - 1) {
      setCurrentQuestionIdx(idx => idx + 1);
      setSelectedOption(null);
      setFreeTextAnswer('');
      setIsAnswerSubmitted(false);
    } else {
      setShowResults(true);
    }
  };

  // -------------------------
  // RESULTS VIEW
  // -------------------------
  if (showResults) {
    return (
      <div className="app-container">
        <div className="glass-panel results-container">
          <div className="q-badge">Quiz Completed</div>
          <h2>Your Results: {selectedQuiz.name}</h2>
          <div className="score-circle">
            <div className="score-number">{score}/{selectedQuiz.questions.length}</div>
            <div className="score-text">Score</div>
          </div>
          <div className="results-summary">
            <div className="summary-item">
              <span>Total Questions</span>
              <strong>{selectedQuiz.questions.length}</strong>
            </div>
            <div className="summary-item">
              <span>Correct Answers</span>
              <strong style={{ color: 'var(--success)' }}>{score}</strong>
            </div>
            <div className="summary-item">
              <span>Accuracy</span>
              <strong>{Math.round((score / selectedQuiz.questions.length) * 100)}%</strong>
            </div>
          </div>
          <div className="actions" style={{ justifyContent: 'center', width: '100%', flexWrap: 'wrap', gap: '1rem' }}>
            <button className="primary-btn" onClick={() => { resetQuizState(); handleStart(); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
              Try Again
            </button>
            <button className="primary-btn" onClick={handleBackToMenu} style={{ background: 'transparent', border: '1px solid var(--primary)', color: 'var(--primary)', boxShadow: 'none' }}>
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------
  // MC V1 / V2 LOGIC
  // -------------------------
  const handleMCOptionSelect = (label: string) => {
    if (!isAnswerSubmitted) {
      setSelectedOption(label);
    }
  };

  const handleMCSubmit = () => {
    if (!selectedOption) return;
    setIsAnswerSubmitted(true);
    
    let isCorrect = false;
    if (selectedQuiz.type === 'mc_v3') {
      const selectedIndex = currentQuestion.options?.findIndex((_, idx) => String.fromCharCode(65 + idx) === selectedOption);
      if (selectedIndex === currentQuestion.correct_index) isCorrect = true;
    } else {
      if (selectedOption === currentQuestion.answer) isCorrect = true;
    }

    if (isCorrect) {
      setScore(s => s + 1);
    }
  };

  const getMCLetter = (opt: any, index: number): string => {
    if (selectedQuiz.type === 'mc_v2') return (opt as OptionV2).label;
    if (selectedQuiz.type === 'mc_v3') return String.fromCharCode(65 + index);
    // v1 is string "A: text"
    return typeof opt === 'string' ? opt.split(':')[0].trim() : '';
  };

  const getMCText = (opt: any): string => {
    if (selectedQuiz.type === 'mc_v2') return (opt as OptionV2).text;
    if (selectedQuiz.type === 'mc_v3') return opt;
    // v1
    if (typeof opt === 'string') {
      const idx = opt.indexOf(':');
      if (idx !== -1) return opt.substring(idx + 1).trim();
      return opt;
    }
    return '';
  };

  // -------------------------
  // FREE TEXT LOGIC
  // -------------------------
  const handleFreeTextSubmit = () => {
    setIsAnswerSubmitted(true);
  };

  const handleSelfGrade = (isCorrect: boolean) => {
    if (isCorrect) setScore(s => s + 1);
    handleNext();
  };


  return (
    <div className="app-container">
      <div className="glass-panel">
        <div className="quiz-header" style={{ position: 'relative' }}>
          <button 
            onClick={handleBackToMenu} 
            style={{ position: 'absolute', top: 0, left: 0, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg> Back
          </button>
          
          <div className="q-badge" style={{ marginTop: '0.5rem' }}>Question {currentQuestionIdx + 1} of {selectedQuiz.questions.length}</div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${progressPercentage}%` }}></div>
          </div>
          <h2 style={{ textAlign: 'left', marginBottom: '0' }}>{currentQuestion.question}</h2>
        </div>

        {selectedQuiz.type === 'free_text' ? (
          <div>
            {!isAnswerSubmitted ? (
              <>
                <textarea 
                  value={freeTextAnswer}
                  onChange={(e) => setFreeTextAnswer(e.target.value)}
                  placeholder="Type your answer here, or just think about it and click 'Reveal Answer'..."
                  style={{ 
                    width: '100%', 
                    height: '150px', 
                    background: 'rgba(255,255,255,0.05)', 
                    border: '1px solid var(--glass-border)', 
                    borderRadius: 'var(--border-radius)', 
                    padding: '1rem', 
                    color: 'var(--text-main)', 
                    fontSize: '1rem',
                    resize: 'vertical',
                    marginBottom: '1rem'
                  }}
                />
                <div className="actions">
                  <button className="primary-btn" onClick={handleFreeTextSubmit}>
                    Reveal Answer
                  </button>
                </div>
              </>
            ) : (
              <div>
                <div style={{ marginBottom: '1.5rem', opacity: 0.8 }}>
                  <strong style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Your Answer:</strong>
                  <em>{freeTextAnswer || "(No written answer provided)"}</em>
                </div>
                
                <div className="feedback-box correct" style={{ margin: '0 0 2rem 0' }}>
                  <div className="feedback-title">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    Official Answer
                  </div>
                  <div className="explanation-text" style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                    {currentQuestion.answer}
                  </div>
                  {currentQuestion.explanation && (
                    <div className="explanation-text" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--glass-border)' }}>
                      <strong>Explanation:</strong> {currentQuestion.explanation}
                    </div>
                  )}
                  {currentQuestion.bs7671_ref && (
                    <div className="explanation-text" style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                      <strong>Reference:</strong> BS7671 {currentQuestion.bs7671_ref}
                    </div>
                  )}
                  {currentQuestion.diagram_description && (
                    <div className="explanation-text" style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                      <strong>Diagram:</strong> {currentQuestion.diagram_description}
                    </div>
                  )}
                </div>
                
                <h3 style={{ textAlign: 'center', marginBottom: '1rem', fontSize: '1.1rem' }}>Did you get it right?</h3>
                <div className="actions" style={{ justifyContent: 'center', borderTop: 'none', paddingTop: 0, gap: '1rem' }}>
                  <button className="primary-btn" style={{ background: 'var(--error)' }} onClick={() => handleSelfGrade(false)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    Incorrect
                  </button>
                  <button className="primary-btn" style={{ background: 'var(--success)' }} onClick={() => handleSelfGrade(true)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    Correct
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* MULTIPLE CHOICE V1 / V2 RENDER */
          <div>
            <div className="options-grid">
              {currentQuestion.options?.map((opt, index) => {
                const letter = getMCLetter(opt, index);
                const text = getMCText(opt);
                const isSelected = selectedOption === letter;
                const isCorrectAnswer = selectedQuiz.type === 'mc_v3' ? index === currentQuestion.correct_index : letter === currentQuestion.answer;
                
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
                    onClick={() => handleMCOptionSelect(letter)}
                    disabled={isAnswerSubmitted}
                  >
                    <span className="option-letter">{letter}</span>
                    <span style={{ flex: 1, textAlign: 'left' }}>{text}</span>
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

            {isAnswerSubmitted && (
              <div className={`feedback-box ${selectedQuiz.type === 'mc_v3' ? (currentQuestion.options?.findIndex((_, idx) => String.fromCharCode(65 + idx) === selectedOption) === currentQuestion.correct_index ? 'correct' : 'incorrect') : (selectedOption === currentQuestion.answer ? 'correct' : 'incorrect')}`}>
                <div className="feedback-title">
                  {(selectedQuiz.type === 'mc_v3' ? (currentQuestion.options?.findIndex((_, idx) => String.fromCharCode(65 + idx) === selectedOption) === currentQuestion.correct_index) : (selectedOption === currentQuestion.answer)) ? (
                    <>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                      Correct!
                    </>
                  ) : (
                    <>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      Incorrect. The correct answer is {selectedQuiz.type === 'mc_v3' ? String.fromCharCode(65 + (currentQuestion.correct_index || 0)) : currentQuestion.answer}.
                    </>
                  )}
                </div>
                
                {(selectedQuiz.type === 'mc_v1' || selectedQuiz.type === 'mc_v3') && currentQuestion.explanation && (
                  <div className="explanation-text" style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                    <strong>Explanation:</strong> {currentQuestion.explanation}
                  </div>
                )}
                
                {selectedQuiz.type === 'mc_v3' && currentQuestion.bs_ref && (
                  <div className="explanation-text" style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                    <strong>Reference:</strong> BS7671 {currentQuestion.bs_ref}
                  </div>
                )}
                
                {selectedQuiz.type === 'mc_v2' && (
                  <>
                    <div className="explanation-text" style={{ marginTop: '0.5rem' }}>
                      <strong>Feedback on your choice:</strong> {(currentQuestion.options?.find((o, idx) => getMCLetter(o, idx) === selectedOption) as OptionV2)?.explanation}
                    </div>
                    {selectedOption !== currentQuestion.answer && (
                      <div className="explanation-text" style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--glass-border)' }}>
                        <strong>Correct Answer Explanation:</strong> {(currentQuestion.options?.find((o, idx) => getMCLetter(o, idx) === currentQuestion.answer) as OptionV2)?.explanation}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="actions">
              {!isAnswerSubmitted ? (
                <button className="primary-btn" onClick={handleMCSubmit} disabled={!selectedOption}>
                  Submit Answer
                </button>
              ) : (
                <button className="primary-btn" onClick={handleNext}>
                  {currentQuestionIdx === selectedQuiz.questions.length - 1 ? 'Show Results' : 'Next Question'}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
