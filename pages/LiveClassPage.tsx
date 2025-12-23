import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCoins } from '../hooks/useCoins';

interface SessionData {
  teacher: {
    name: string;
    skill: string;
    coins: number;
    duration: string;
  };
  learner: {
    name: string;
    skill: string;
  };
  videos?: string[];
  assessments?: string[];
  completed?: boolean;
}

interface ChatMessage {
    sender: 'teacher' | 'learner';
    text: string;
}

const LiveClassPage: React.FC = () => {
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [rating, setRating] = useState('5 Star (Excellent)');
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  
  const { user } = useAuth();
  const { addCoins } = useCoins();
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const chatContainerRef = useRef<HTMLDivElement>(null);
  
  // New State for Teacher Content Inputs
  const [newVideoLink, setNewVideoLink] = useState('');
  const [newAssessment, setNewAssessment] = useState('');

  const chatKey = sessionData ? `skillhive_live_chat_${sessionData.teacher.name}_${sessionData.learner.name}` : null;
  const isCurrentUserTeacher = user?.name === sessionData?.teacher.name;

  useEffect(() => {
    try {
      const data = localStorage.getItem('skillhive_acceptedData');
      if (data) {
        const parsedData = JSON.parse(data);
        // Ensure arrays exist
        if(!parsedData.videos) parsedData.videos = [];
        if(!parsedData.assessments) parsedData.assessments = [];
        setSessionData(parsedData);
        setIsCompleted(parsedData.completed || false);
      }
    } catch (error) {
      console.error('Failed to load session data', error);
    }
  }, []);

  useEffect(() => {
    if (chatKey) {
        try {
            const storedHistory = localStorage.getItem(chatKey);
            if (storedHistory) {
                setChatHistory(JSON.parse(storedHistory));
            } else if (sessionData) {
                setChatHistory([{ sender: 'teacher', text: `Hi ${sessionData.learner.name}! Let's start our session on ${sessionData.teacher.skill}.` }]);
            }
        } catch (error) { console.error("Failed to load chat history", error) }
    }
  }, [chatKey, sessionData]);

  useEffect(() => {
    if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  const handleSendMessage = () => {
    if (!userInput.trim() || !sessionData || !user) return;
    
    const senderRole: 'teacher' | 'learner' = isCurrentUserTeacher ? 'teacher' : 'learner';

    const newUserMessage: ChatMessage = { sender: senderRole, text: userInput };
    const updatedHistory = [...chatHistory, newUserMessage];
    setChatHistory(updatedHistory);
    setUserInput('');

    if (chatKey) {
        localStorage.setItem(chatKey, JSON.stringify(updatedHistory));
    }
  };
  
  const handleFileShare = (e: React.FormEvent) => {
    e.preventDefault();
    if (file) {
      setMessage(`Successfully shared "${file.name}"!`);
      setFile(null);
      (document.getElementById('file-upload') as HTMLInputElement).value = '';
    } else {
      setMessage('Please select a file to share.');
    }
  };

  const handleCompleteCourse = () => {
    if (!sessionData || isCompleted || !isCurrentUserTeacher) return;

    addCoins(sessionData.teacher.coins, 'app');

    setIsCompleted(true);
    const updatedSessionData = { ...sessionData, completed: true };
    localStorage.setItem('skillhive_acceptedData', JSON.stringify(updatedSessionData));
    setSessionData(updatedSessionData);

    setMessage(`✅ Course completed! ${sessionData.teacher.coins} coins awarded to ${sessionData.teacher.name}.`);
  };

  const handleAddVideo = () => {
      if (!newVideoLink.trim() || !sessionData) return;
      const updatedVideos = [...(sessionData.videos || []), newVideoLink];
      const updatedSession = { ...sessionData, videos: updatedVideos };
      setSessionData(updatedSession);
      localStorage.setItem('skillhive_acceptedData', JSON.stringify(updatedSession));
      setNewVideoLink('');
  };

  const handleAddAssessment = () => {
      if (!newAssessment.trim() || !sessionData) return;
      const updatedAssessments = [...(sessionData.assessments || []), newAssessment];
      const updatedSession = { ...sessionData, assessments: updatedAssessments };
      setSessionData(updatedSession);
      localStorage.setItem('skillhive_acceptedData', JSON.stringify(updatedSession));
      setNewAssessment('');
  };

  if (!sessionData) {
    return <div className="text-center p-8">Loading session details...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg">
      <header className="text-center mb-8 border-b pb-4 border-gray-200 dark:border-gray-700">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">🔥 Live Class Session</h1>
      </header>
      
      <section className="mb-8">
        <h2 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-4">Class Details</h2>
        <div className="bg-purple-50 dark:bg-gray-700 p-6 rounded-lg border-l-4 border-purple-500">
            <div className="grid grid-cols-2 gap-4">
                <p><strong>Teacher:</strong></p><p>{sessionData.teacher.name}</p>
                <p><strong>Learner:</strong></p><p>{sessionData.learner.name}</p>
                <p><strong>Course:</strong></p><p>{sessionData.teacher.skill}</p>
            </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div className="space-y-8">
              <section className="bg-gray-50 dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-4"><i className="fas fa-video mr-2 text-blue-500"></i>Recorded Videos</h2>
                {sessionData.videos && sessionData.videos.length > 0 ? (
                    <ul className="list-disc list-inside space-y-2">
                        {sessionData.videos.map((vid, i) => (
                            <li key={i} className="text-blue-600 underline truncate"><a href={vid} target="_blank" rel="noopener noreferrer">{vid}</a></li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-gray-500 text-sm">No videos uploaded yet.</p>
                )}
                
                {isCurrentUserTeacher && (
                    <div className="mt-4 flex gap-2">
                        <input type="text" value={newVideoLink} onChange={e => setNewVideoLink(e.target.value)} placeholder="Paste video link here" className="flex-1 p-2 text-sm border rounded" />
                        <button onClick={handleAddVideo} className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600">Add</button>
                    </div>
                )}
              </section>

              <section className="bg-gray-50 dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-4"><i className="fas fa-clipboard-list mr-2 text-orange-500"></i>Assessments & Exams</h2>
                {sessionData.assessments && sessionData.assessments.length > 0 ? (
                    <ul className="list-disc list-inside space-y-2">
                        {sessionData.assessments.map((task, i) => (
                            <li key={i} className="text-gray-800 dark:text-gray-200">{task}</li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-gray-500 text-sm">No assessments assigned yet.</p>
                )}

                 {isCurrentUserTeacher && (
                    <div className="mt-4 flex gap-2">
                        <input type="text" value={newAssessment} onChange={e => setNewAssessment(e.target.value)} placeholder="Add quiz link or task" className="flex-1 p-2 text-sm border rounded" />
                        <button onClick={handleAddAssessment} className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600">Add</button>
                    </div>
                )}
              </section>

               <section>
                <h2 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-4">Share Files</h2>
                <form onSubmit={handleFileShare} className="flex flex-col gap-2">
                    <input type="file" id="file-upload" onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 dark:file:bg-purple-900 dark:file:text-purple-300 file:text-purple-700 hover:file:bg-purple-100" />
                    <button type="submit" className="py-2 bg-purple-500 text-white font-semibold rounded-lg hover:bg-purple-600 transition shadow-md">
                        Share File
                    </button>
                </form>
                {message && <p className="mt-2 text-green-600 text-sm">{message}</p>}
              </section>
          </div>

          {/* Right Column */}
          <div className="space-y-8">
             <section>
                <a href="#" target="_blank" rel="noopener noreferrer" className="w-full text-center block py-4 px-4 bg-blue-600 text-white rounded-xl font-bold text-xl hover:bg-blue-700 transition-all duration-300 shadow-xl transform hover:scale-105">
                    <i className="fas fa-video mr-3"></i> Join Zoom Class (Saturday)
                </a>
                <p className="text-center text-sm text-gray-500 mt-2">Class scheduled every Saturday at 10 AM.</p>
              </section>

              <section className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 flex flex-col h-[500px]">
                <div className="p-4 border-b dark:border-gray-700 font-bold text-gray-700 dark:text-gray-200">
                    <i className="fas fa-comments mr-2"></i>Live Chat
                </div>
                <div ref={chatContainerRef} className="flex-grow p-4 space-y-4 overflow-y-auto bg-gray-50 dark:bg-gray-900">
                    {chatHistory.map((msg, index) => {
                        const isMyMessage = (isCurrentUserTeacher && msg.sender === 'teacher') || (!isCurrentUserTeacher && msg.sender === 'learner');
                        return (
                            <div key={index} className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-xs px-4 py-2 rounded-2xl ${isMyMessage ? 'bg-purple-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'}`}>
                                    <p className="text-xs opacity-75 mb-1">{msg.sender === 'teacher' ? 'Teacher' : 'Student'}</p>
                                    <p>{msg.text}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="p-4 border-t dark:border-gray-700 flex items-center">
                    <input
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type a message..."
                        className="flex-grow p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700"
                    />
                    <button onClick={handleSendMessage} className="ml-3 py-2 px-4 bg-purple-500 text-white rounded-lg font-semibold hover:bg-purple-600">
                        <i className="fas fa-paper-plane"></i>
                    </button>
                </div>
            </section>
          </div>
      </div>
      
      <hr className="my-8 dark:border-gray-600"/>

      <section className="my-8 text-center bg-gray-100 dark:bg-gray-700 p-6 rounded-xl">
        <h2 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-4">Course Actions</h2>
        {!isCurrentUserTeacher && (
             <div className="mb-4">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Rate this Session</label>
                <select value={rating} onChange={(e) => setRating(e.target.value)} className="p-2 border border-gray-300 rounded mb-2">
                    <option>5 Star (Excellent)</option>
                    <option>4 Star (Good)</option>
                    <option>3 Star (Average)</option>
                    <option>2 Star (Below Average)</option>
                    <option>1 Star (Poor)</option>
                </select>
             </div>
        )}
        
        {isCompleted ? (
            <div className="p-4 bg-green-200 text-green-800 rounded-lg inline-block">
                <p className="font-bold"><i className="fas fa-check-circle mr-2"></i>Course Completed</p>
            </div>
        ) : (
            <button
                onClick={handleCompleteCourse}
                disabled={!isCurrentUserTeacher}
                className="py-3 px-8 bg-green-500 text-white rounded-lg font-bold shadow-lg hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isCurrentUserTeacher ? 'Mark Course as Complete & Collect Coins' : 'Waiting for Teacher to Complete'}
            </button>
        )}
      </section>
    </div>
  );
};

export default LiveClassPage;