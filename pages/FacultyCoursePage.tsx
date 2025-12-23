import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FACULTY_COURSES_DATA } from '../constants';

interface ChatMessage {
    sender: 'user' | 'faculty';
    text: string;
}

const StarRating = ({ onRate }: { onRate: (rating: number) => void }) => {
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);

    return (
        <div className="flex items-center justify-center space-x-1">
            {[...Array(5)].map((_, index) => {
                const starValue = index + 1;
                return (
                    <button
                        key={starValue}
                        type="button"
                        className={`text-3xl transition-colors ${starValue <= (hover || rating) ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'}`}
                        onClick={() => {
                            setRating(starValue);
                            onRate(starValue);
                        }}
                        onMouseEnter={() => setHover(starValue)}
                        onMouseLeave={() => setHover(0)}
                    >
                        <i className="fas fa-star"></i>
                    </button>
                );
            })}
        </div>
    );
};


const FacultyCoursePage: React.FC = () => {
    const { courseId } = useParams<{ courseId: string }>();
    const { user } = useAuth();
    const course = useMemo(() => FACULTY_COURSES_DATA.find(c => c.id === courseId), [courseId]);
    const courseChatKey = `skillhive_chat_${courseId}_${user?.email}`;
    
    // Zoom Countdown State
    const [timeLeft, setTimeLeft] = useState<string>('');
    const [zoomDay, setZoomDay] = useState<string>('');
    const [isClassLive, setIsClassLive] = useState(false);

    // Dynamic Faculty Name
    const [actualFacultyName, setActualFacultyName] = useState<string>('');

    // User-to-Faculty Chat State
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [userInput, setUserInput] = useState('');
    const chatContainerRef = useRef<HTMLDivElement>(null);

    // Rating State
    const [ratingSubmitted, setRatingSubmitted] = useState(false);

    // Assignment Upload State
    const [assignmentFile, setAssignmentFile] = useState<File | null>(null);
    const [assignmentMsg, setAssignmentMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

    // Fetch accepted faculty name
    useEffect(() => {
        if (!user || !courseId) return;
        const requests = JSON.parse(localStorage.getItem('skillhive_faculty_requests') || '[]');
        const myRequest = requests.find((req: any) => req.studentEmail === user.email && req.courseId === courseId);
        
        if (myRequest && myRequest.acceptedBy) {
            setActualFacultyName(myRequest.acceptedBy);
        } else {
            setActualFacultyName(course?.faculty.name || 'Faculty');
        }
    }, [user, courseId, course]);

    // Effect to load chat history and Poll for updates
    useEffect(() => {
        if (!course || !actualFacultyName) return;

        const loadChat = () => {
            try {
                const storedHistory = localStorage.getItem(courseChatKey);
                if (storedHistory) {
                    const parsed = JSON.parse(storedHistory);
                    setChatHistory(prev => {
                        // Only update if length changed to avoid redraws/scroll issues if possible, 
                        // but for simple polling, straight update is safer for consistency
                        if (JSON.stringify(prev) !== JSON.stringify(parsed)) {
                            return parsed;
                        }
                        return prev;
                    });
                } else {
                    // Initial welcome message if no chat exists
                    const initialMessage: ChatMessage = { sender: 'faculty', text: `Hi! I'm ${actualFacultyName}. Feel free to ask any questions about the course here.` };
                    setChatHistory([initialMessage]);
                    localStorage.setItem(courseChatKey, JSON.stringify([initialMessage]));
                }
            } catch (error) {
                console.error("Failed to parse chat history from localStorage", error);
            }
        };

        loadChat();
        const interval = setInterval(loadChat, 1000); // Poll every second for new messages from teacher

        return () => clearInterval(interval);
    }, [courseChatKey, course, actualFacultyName]);

    useEffect(() => {
        // Scroll to bottom of chat on new message
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);

    // Effect for Zoom Countdown Timer
    useEffect(() => {
        const getNextSaturday = () => {
            const now = new Date();
            const day = now.getDay(); // 0=Sun, 6=Sat
            const hour = now.getHours();

            let nextClass = new Date(now);
            nextClass.setHours(10, 0, 0, 0); // Class is at 10 AM on Saturday

            const daysUntilSaturday = (6 - day + 7) % 7;
            
            if (daysUntilSaturday === 0 && hour >= 10) {
                // It's Saturday, but class time has passed. Go to next Saturday.
                nextClass.setDate(now.getDate() + 7);
            } else {
                nextClass.setDate(now.getDate() + daysUntilSaturday);
            }
            return nextClass;
        };
        
        const nextClassDate = getNextSaturday();
        setZoomDay('Saturday');

        const interval = setInterval(() => {
            const now = new Date().getTime();
            const distance = nextClassDate.getTime() - now;

            if (distance < 0) {
                // Class is effectively "live" for the demo if time passed, or reset for next week
                setIsClassLive(true); 
                setTimeLeft("Live Now!");
                // Optionally verify if it's within 1-2 hours of start time
                return;
            } else {
                setIsClassLive(false);
            }

            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const handleSendMessage = () => {
        if (!userInput.trim()) return;
    
        const newUserMessage: ChatMessage = { sender: 'user', text: userInput };
        const updatedHistory = [...chatHistory, newUserMessage];
        
        setChatHistory(updatedHistory);
        setUserInput('');
        localStorage.setItem(courseChatKey, JSON.stringify(updatedHistory));
    };

    const handleAssignmentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!assignmentFile) {
            setAssignmentMsg({ text: "⚠ Please select a file first.", type: 'error' });
            return;
        }

        // Save assignment to localStorage for the teacher to see
        const newAssignment = {
            id: Date.now().toString(),
            studentEmail: user?.email,
            studentName: user?.name,
            courseId: course?.id,
            courseTitle: course?.title,
            fileName: assignmentFile.name,
            timestamp: Date.now(),
            status: 'submitted'
        };

        const existingAssignments = JSON.parse(localStorage.getItem('skillhive_assignments') || '[]');
        localStorage.setItem('skillhive_assignments', JSON.stringify([...existingAssignments, newAssignment]));

        setAssignmentMsg({ text: `✅ Assignment "${assignmentFile.name}" submitted successfully! Sent to ${actualFacultyName}.`, type: 'success' });
        setAssignmentFile(null);
        // Reset the file input visually
        const fileInput = document.getElementById(`assignmentUpload-${course?.id}`) as HTMLInputElement;
        if (fileInput) fileInput.value = '';
    };
    
    const handleRatingSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setRatingSubmitted(true);
    };

    const handleJoinZoom = () => {
        // Simulate joining a zoom meeting
        window.open('https://zoom.us/j/123456789', '_blank');
    };

    if (!course) {
        return (
            <div className="text-center p-8">
                <h2 className="text-2xl font-bold text-red-500">Course Not Found</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">The course you are looking for does not exist.</p>
                <Link to="/learn-with-faculty" className="mt-4 inline-block py-2 px-4 bg-purple-500 text-white rounded-lg">Back to Courses</Link>
            </div>
        );
    }

    return (
        <div className="space-y-12">
            {/* Header */}
            <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">{course.title}</h1>
                <p className="text-lg text-gray-600 dark:text-gray-400">with {actualFacultyName}</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Zoom and Chat */}
                <div className="lg:col-span-1 space-y-8">
                    {/* Zoom Countdown */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-blue-500"></div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                            <i className="fas fa-video mr-2 text-blue-500"></i>
                            Live Class
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Every Saturday at 10:00 AM</p>
                        
                        <div className="text-3xl font-mono font-bold text-gray-800 dark:text-white mb-4 bg-gray-100 dark:bg-gray-700 py-2 rounded">
                            {timeLeft || 'Loading...'}
                        </div>

                        <button 
                            onClick={handleJoinZoom}
                            className={`w-full py-3 px-4 rounded-lg font-bold text-white shadow-lg transition-all transform hover:scale-105 ${isClassLive ? 'bg-red-600 hover:bg-red-700 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'}`}
                        >
                            <i className="fas fa-video mr-2"></i> 
                            {isClassLive ? 'JOIN LIVE NOW' : 'Join Zoom Room'}
                        </button>
                    </div>

                    {/* Faculty Chat Box */}
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg flex flex-col h-[500px]">
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white p-4 border-b dark:border-gray-700"><i className="fas fa-comments mr-2 text-purple-500"></i>Chat with {actualFacultyName}</h3>
                        <div ref={chatContainerRef} className="flex-grow p-4 space-y-4 overflow-y-auto">
                            {chatHistory.map((msg, index) => (
                                <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <p className={`max-w-xs md:max-w-sm lg:max-w-xs px-4 py-2 rounded-2xl ${msg.sender === 'user' ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'}`}>
                                        {msg.text}
                                    </p>
                                </div>
                            ))}
                        </div>
                        <div className="p-4 border-t dark:border-gray-700 flex items-center">
                            <input
                                type="text"
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                                placeholder="Ask a question..."
                                className="flex-grow p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 dark:bg-gray-700"
                            />
                            <button onClick={handleSendMessage} className="ml-3 py-2 px-4 bg-purple-500 text-white rounded-lg font-semibold hover:bg-purple-600">
                                <i className="fas fa-paper-plane"></i>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right Column: Videos, Notices, Rating */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Videos and Notices */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
                        <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">📹 Teaching Videos</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           {course.videos.map((video, index) => (
                               <video key={index} controls src={video} className="w-full rounded-lg shadow-md"></video>
                           ))}
                        </div>

                        <div className="mt-8 p-6 bg-yellow-50 border border-yellow-200 dark:bg-gray-700 dark:border-gray-600 rounded-lg">
                            <h3 className="text-xl font-semibold mb-3 text-yellow-800 dark:text-yellow-300">📢 Notices</h3>
                            <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300">
                               {course.notices.map((notice, index) => (
                                   <li key={index} dangerouslySetInnerHTML={{ __html: notice }}></li>
                               ))}
                            </ul>
                        </div>
                    </div>

                    {/* Assignment Upload Section */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
                        <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">📂 Upload Your Assignment</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Submit your work here. {actualFacultyName} will review it.</p>
                        <form onSubmit={handleAssignmentSubmit} className="flex flex-col sm:flex-row items-center gap-4">
                           <input 
                             type="file" 
                             id={`assignmentUpload-${course.id}`}
                             onChange={(e) => setAssignmentFile(e.target.files ? e.target.files[0] : null)}
                             className="flex-grow w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 dark:file:bg-purple-900 dark:file:text-purple-300 file:text-purple-700 hover:file:bg-purple-100" 
                           />
                           <button type="submit" className="w-full sm:w-auto py-2 px-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-semibold hover:from-purple-600 hover:to-pink-600 transition-all duration-300 shadow-lg">
                               Submit Assignment
                           </button>
                        </form>
                        {assignmentMsg && (
                           <p className={`mt-3 text-sm font-semibold ${assignmentMsg.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                               {assignmentMsg.text}
                           </p>
                        )}
                    </div>

                    {/* Rating Section */}
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg text-center">
                        {ratingSubmitted ? (
                            <div>
                                <h3 className="text-xl font-bold text-green-500 mb-2">Thank you for your feedback!</h3>
                                <p className="text-gray-600 dark:text-gray-400">Your rating helps us improve our courses.</p>
                            </div>
                        ) : (
                            <form onSubmit={handleRatingSubmit}>
                                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">Rate this Course</h3>
                                <StarRating onRate={(rating) => console.log(`Rated with ${rating} stars`)} />
                                <button type="submit" className="mt-4 py-2 px-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-md hover:opacity-90 transition duration-300">
                                    Submit Rating
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FacultyCoursePage;