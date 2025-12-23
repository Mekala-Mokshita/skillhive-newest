import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCoins } from '../hooks/useCoins';
import { FACULTY_COURSES_DATA } from '../constants';
import { FacultyCourse } from '../types';

interface ChatMessage {
    sender: 'user' | 'faculty';
    text: string;
}

const LearnWithFacultyPage: React.FC = () => {
    const { user, updateUser } = useAuth();
    const { spendCoins, addCoins } = useCoins();
    const navigate = useNavigate();

    // -- Teacher State --
    const [facultyRequests, setFacultyRequests] = useState<any[]>([]);
    const [myStudents, setMyStudents] = useState<any[]>([]);
    
    // Chat Modal State
    const [activeChatStudent, setActiveChatStudent] = useState<any | null>(null);
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [teacherInput, setTeacherInput] = useState('');
    const chatContainerRef = useRef<HTMLDivElement>(null);

    // Assignment Viewing State
    const [viewAssignmentsStudent, setViewAssignmentsStudent] = useState<any | null>(null);
    const [studentAssignments, setStudentAssignments] = useState<any[]>([]);

    useEffect(() => {
        if (user?.role === 'teacher') {
            const loadTeacherData = () => {
                const allRequests = JSON.parse(localStorage.getItem('skillhive_faculty_requests') || '[]');
                
                // 1. Pending Requests
                const pending = allRequests.filter((req: any) => req.status === 'pending');
                setFacultyRequests(pending);

                // 2. My Accepted Students (Filter by name if you want strict privacy, for now showing all accepted by this user)
                const accepted = allRequests.filter((req: any) => req.status === 'accepted' && (req.acceptedBy === user.name || !req.acceptedBy)); 
                setMyStudents(accepted);
            };
            loadTeacherData();
            const interval = setInterval(loadTeacherData, 2000);
            return () => clearInterval(interval);
        }
    }, [user]);

    // -- Chat Polling for Teacher --
    useEffect(() => {
        if (activeChatStudent) {
            const chatKey = `skillhive_chat_${activeChatStudent.courseId}_${activeChatStudent.studentEmail}`;
            const loadChat = () => {
                const storedHistory = localStorage.getItem(chatKey);
                if (storedHistory) {
                    setChatHistory(JSON.parse(storedHistory));
                } else {
                     setChatHistory([]);
                }
            };
            loadChat();
            const interval = setInterval(loadChat, 1000); // Poll for student messages
            return () => clearInterval(interval);
        }
    }, [activeChatStudent]);
    
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);


    // -- Student State --
    const enrolledCourseIds = user?.enrolledFacultyCourses || [];

    // -- Teacher Handlers --
    const handleAcceptFacultyRequest = (request: any) => {
        const allRequests = JSON.parse(localStorage.getItem('skillhive_faculty_requests') || '[]');
        const updatedRequests = allRequests.map((req: any) => {
            if (req.studentEmail === request.studentEmail && req.courseId === request.courseId) {
                return { 
                    ...req, 
                    status: 'accepted',
                    acceptedBy: user?.name || 'Faculty' // Store the specific teacher's name
                };
            }
            return req;
        });
        localStorage.setItem('skillhive_faculty_requests', JSON.stringify(updatedRequests));
        setFacultyRequests(prev => prev.filter(req => req !== request));
        alert(`✅ Accepted ${request.studentName} into the course! They now have access.`);
    };
    
    const openChat = (student: any) => {
        setActiveChatStudent(student);
    };

    const closeChat = () => {
        setActiveChatStudent(null);
        setChatHistory([]);
    };

    const handleSendTeacherMessage = () => {
        if (!teacherInput.trim() || !activeChatStudent) return;
        
        const chatKey = `skillhive_chat_${activeChatStudent.courseId}_${activeChatStudent.studentEmail}`;
        const newMessage: ChatMessage = { sender: 'faculty', text: teacherInput };
        const updatedHistory = [...chatHistory, newMessage];
        
        setChatHistory(updatedHistory);
        localStorage.setItem(chatKey, JSON.stringify(updatedHistory));
        setTeacherInput('');
    };

    // Assignment Viewing Logic
    const openAssignments = (student: any) => {
        setViewAssignmentsStudent(student);
        const allAssignments = JSON.parse(localStorage.getItem('skillhive_assignments') || '[]');
        const filtered = allAssignments.filter((a: any) => 
            a.studentEmail === student.studentEmail && a.courseId === student.courseId
        );
        setStudentAssignments(filtered);
    };

    const closeAssignments = () => {
        setViewAssignmentsStudent(null);
        setStudentAssignments([]);
    };
    
    const handleStartZoom = () => {
        window.open('https://zoom.us/start/videomeeting', '_blank');
    };

    // -- Student Handlers --
    const handleEnroll = (course: FacultyCourse) => {
        if (!user || enrolledCourseIds.includes(course.id)) return;
    
        const completeEnrollment = (deducted: boolean) => {
             // 1. Update User State (Add to enrolled list)
            updateUser({
                ...user,
                enrolledFacultyCourses: [...user.enrolledFacultyCourses, course.id]
            });

            // 2. Create a "Pending Request" for the Faculty/Teacher to see
            const requests = JSON.parse(localStorage.getItem('skillhive_faculty_requests') || '[]');
            requests.push({
                studentEmail: user.email,
                studentName: user.name,
                courseId: course.id,
                courseTitle: course.title,
                facultyName: course.faculty.name, // Default/Placeholder until accepted
                status: 'pending',
                timestamp: Date.now()
            });
            localStorage.setItem('skillhive_faculty_requests', JSON.stringify(requests));

            alert(`✅ Enrollment Request Sent! Coins ${deducted ? 'deducted' : 'paid'}. Please wait for a Faculty member to accept your request.`);
            navigate(`/faculty-course/${course.id}`);
        };

        if (spendCoins(course.price)) {
            completeEnrollment(true);
        } else {
             if (window.confirm(`Not enough coins! Pay using card/UPI to get more? (₹100 = 10 coins)`)) {
                const amountStr = window.prompt("Enter amount to pay in ₹ (e.g., 100 for 10 coins)");
                const amount = parseInt(amountStr || '0', 10);
                
                if (amount > 0) {
                    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
                    alert(`🔐 Your Payment OTP is: ${generatedOtp}`);
                    const enteredOtp = window.prompt(`Enter the OTP (${generatedOtp}) to confirm payment:`);
                    
                    if (enteredOtp === generatedOtp) {
                        const coinsToAdd = Math.floor(amount / 10);
                        const newPurchasedTotal = (user.purchasedCoins || 0) + coinsToAdd;
                        const newGrandTotal = (user.appCoins || 0) + newPurchasedTotal;
                        
                        if (newGrandTotal >= course.price) {
                            let priceToPay = course.price;
                            let finalApp = user.appCoins || 0;
                            let finalPurchased = newPurchasedTotal;

                            const fromApp = Math.min(priceToPay, finalApp);
                            finalApp -= fromApp;
                            priceToPay -= fromApp;
                            
                            if(priceToPay > 0) {
                                finalPurchased -= priceToPay;
                            }
                            
                            updateUser({
                                ...user,
                                appCoins: finalApp,
                                purchasedCoins: finalPurchased
                            });
                            completeEnrollment(false); 
                        } else {
                            addCoins(coinsToAdd, 'purchased');
                            alert(`✅ Payment successful! ${coinsToAdd} coins purchased. You still don't have enough to enroll.`);
                        }
                    } else {
                        alert("❌ Invalid OTP. Payment Failed.");
                    }
                } else {
                    alert("❌ Payment canceled.");
                }
            }
        }
    };

    // --- RENDER FOR TEACHER ---
    if (user?.role === 'teacher') {
        return (
            <div className="container mx-auto px-4 py-8 relative">
                <div className="flex justify-between items-center mb-10">
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-white">
                            👨‍🏫 Faculty Dashboard
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-2">Manage your course enrollments and students.</p>
                    </div>
                    <button 
                        onClick={handleStartZoom}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-full shadow-lg transform hover:scale-105 transition flex items-center"
                    >
                        <i className="fas fa-video mr-2"></i> Start Zoom Class
                    </button>
                </div>
                
                {/* Pending Requests Section */}
                <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg border-2 border-indigo-100 dark:border-indigo-900 mb-10">
                    <h2 className="text-2xl font-bold text-indigo-700 dark:text-indigo-300 mb-6 flex items-center">
                        <i className="fas fa-user-clock mr-3"></i> Pending Enrollment Requests
                    </h2>
                    
                    {facultyRequests.length > 0 ? (
                        <div className="grid gap-4">
                            {facultyRequests.map((req, idx) => (
                                <div key={idx} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg flex flex-col sm:flex-row justify-between items-center border border-gray-200 dark:border-gray-600 shadow-sm transition hover:shadow-md">
                                    <div className="mb-4 sm:mb-0">
                                        <div className="flex items-center gap-3 mb-1">
                                            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold">
                                                {req.studentName.charAt(0)}
                                            </div>
                                            <p className="font-bold text-gray-800 dark:text-white text-lg">{req.studentName}</p>
                                        </div>
                                        <p className="text-gray-600 dark:text-gray-300 ml-1">Wants to join: <strong className="text-indigo-600 dark:text-indigo-400">{req.courseTitle}</strong></p>
                                        <p className="text-xs text-gray-400 ml-1 mt-1">Requested: {new Date(req.timestamp).toLocaleDateString()} {new Date(req.timestamp).toLocaleTimeString()}</p>
                                    </div>
                                    <button 
                                        onClick={() => handleAcceptFacultyRequest(req)}
                                        className="px-8 py-3 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition shadow-lg flex items-center"
                                    >
                                        <i className="fas fa-check-circle mr-2"></i> Accept Student
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
                            <i className="fas fa-inbox text-4xl text-gray-400 mb-3"></i>
                            <p className="text-gray-500 dark:text-gray-400 text-lg">No pending requests.</p>
                        </div>
                    )}
                </div>

                {/* My Accepted Students Section */}
                <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg border-2 border-green-100 dark:border-green-900 mb-10">
                    <h2 className="text-2xl font-bold text-green-700 dark:text-green-300 mb-6 flex items-center">
                        <i className="fas fa-users mr-3"></i> My Class Students
                    </h2>
                    
                    {myStudents.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {myStudents.map((student, idx) => (
                                <div key={idx} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm relative">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold text-xl">
                                            {student.studentName.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-800 dark:text-white">{student.studentName}</p>
                                            <p className="text-xs text-gray-500">{student.studentEmail}</p>
                                        </div>
                                    </div>
                                    <div className="mb-4">
                                         <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full font-semibold">{student.courseTitle}</span>
                                    </div>
                                    <div className="space-y-2">
                                        <button 
                                            onClick={() => openChat(student)}
                                            className="w-full py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2"
                                        >
                                            <i className="fas fa-comments"></i> Chat
                                        </button>
                                        <button 
                                            onClick={() => openAssignments(student)}
                                            className="w-full py-2 bg-orange-500 text-white font-semibold rounded-lg hover:bg-orange-600 transition flex items-center justify-center gap-2"
                                        >
                                            <i className="fas fa-clipboard-check"></i> Check Assignments
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">
                            You haven't accepted any students yet.
                        </div>
                    )}
                </div>
                
                {/* Course List (Reference) */}
                <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Your Courses</h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        {FACULTY_COURSES_DATA.map(c => (
                            <div key={c.id} className="p-4 border rounded-lg flex items-center gap-4 dark:border-gray-700">
                                <img src={c.img} alt={c.title} className="w-16 h-16 rounded object-cover" />
                                <div>
                                    <h4 className="font-bold text-gray-800 dark:text-white">{c.title}</h4>
                                    <p className="text-sm text-gray-500">{c.faculty.name}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* TEACHER CHAT MODAL */}
                {activeChatStudent && (
                    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-gray-800 w-full max-w-lg rounded-xl shadow-2xl flex flex-col h-[600px] animate-fade-in-down">
                            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center bg-purple-600 text-white rounded-t-xl">
                                <div>
                                    <h3 className="font-bold text-lg">{activeChatStudent.studentName}</h3>
                                    <p className="text-xs opacity-80">{activeChatStudent.courseTitle}</p>
                                </div>
                                <button onClick={closeChat} className="text-white hover:text-gray-200">
                                    <i className="fas fa-times text-xl"></i>
                                </button>
                            </div>
                            
                            <div ref={chatContainerRef} className="flex-grow p-4 space-y-4 overflow-y-auto bg-gray-50 dark:bg-gray-900">
                                {chatHistory.length === 0 ? (
                                    <p className="text-center text-gray-400 text-sm mt-4">Start the conversation...</p>
                                ) : (
                                    chatHistory.map((msg, idx) => (
                                        <div key={idx} className={`flex ${msg.sender === 'faculty' ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-xs px-4 py-2 rounded-2xl ${msg.sender === 'faculty' ? 'bg-purple-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'}`}>
                                                <p className="text-xs opacity-75 mb-1">{msg.sender === 'faculty' ? 'You' : activeChatStudent.studentName}</p>
                                                <p>{msg.text}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="p-4 border-t dark:border-gray-700 flex items-center bg-white dark:bg-gray-800 rounded-b-xl">
                                <input
                                    type="text"
                                    value={teacherInput}
                                    onChange={(e) => setTeacherInput(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleSendTeacherMessage()}
                                    placeholder="Type a message..."
                                    className="flex-grow p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                                <button onClick={handleSendTeacherMessage} className="ml-3 py-2 px-4 bg-purple-500 text-white rounded-lg font-semibold hover:bg-purple-600">
                                    <i className="fas fa-paper-plane"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* TEACHER ASSIGNMENTS MODAL */}
                {viewAssignmentsStudent && (
                    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-gray-800 w-full max-w-lg rounded-xl shadow-2xl animate-fade-in-down">
                            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center bg-orange-500 text-white rounded-t-xl">
                                <div>
                                    <h3 className="font-bold text-lg">Assignments: {viewAssignmentsStudent.studentName}</h3>
                                    <p className="text-xs opacity-90">{viewAssignmentsStudent.courseTitle}</p>
                                </div>
                                <button onClick={closeAssignments} className="text-white hover:text-gray-200">
                                    <i className="fas fa-times text-xl"></i>
                                </button>
                            </div>
                            
                            <div className="p-6 max-h-[400px] overflow-y-auto">
                                {studentAssignments.length > 0 ? (
                                    <div className="space-y-4">
                                        {studentAssignments.map((assign, idx) => (
                                            <div key={idx} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-600 flex justify-between items-center">
                                                <div>
                                                    <p className="font-bold text-gray-800 dark:text-white flex items-center">
                                                        <i className="fas fa-file-alt mr-2 text-orange-500"></i>
                                                        {assign.fileName}
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                        Submitted: {new Date(assign.timestamp).toLocaleDateString()} at {new Date(assign.timestamp).toLocaleTimeString()}
                                                    </p>
                                                </div>
                                                <button className="text-blue-500 hover:underline text-sm font-semibold">
                                                    Download
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center text-gray-500 py-8">
                                        <i className="fas fa-folder-open text-4xl mb-3 text-gray-300"></i>
                                        <p>No assignments submitted yet.</p>
                                    </div>
                                )}
                            </div>
                            
                            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-b-xl text-right">
                                <button onClick={closeAssignments} className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-white rounded hover:bg-gray-400 transition">
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // --- RENDER FOR STUDENT ---
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="text-center mb-12">
                <h1 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-white">
                    📚 SkillHive Courses
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">Professional courses to boost your career.</p>
            </div>

            <div className="flex flex-wrap justify-center gap-8">
                {FACULTY_COURSES_DATA.map((course) => (
                    <div key={course.id} className="w-full sm:w-[48%] lg:w-[30%] bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden flex flex-col transform hover:scale-105 transition-transform duration-300">
                        <img className="h-48 w-full object-cover" src={course.img} alt={course.title} />
                        <div className="p-6 flex-grow flex flex-col">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{course.title}</h3>
                            <p className="font-semibold text-indigo-500 dark:text-indigo-400 mb-1">Difficulty: {course.difficulty}</p>
                            <p className="text-lg font-semibold text-red-500 mb-2">Price: {course.price} Coins</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3"><b>Duration:</b> {course.weeks} week(s)</p>

                            {course.languages && (
                                <div className="mb-4">
                                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Select Language:</label>
                                    <select className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500 text-sm">
                                        {course.languages.map(lang => <option key={lang}>{lang}</option>)}
                                    </select>
                                </div>
                            )}

                             {course.cuisine && (
                                <div className="mb-4">
                                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Select Cuisine:</label>
                                    <select className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500 text-sm">
                                        {course.cuisine.map(c => <option key={c}>{c}</option>)}
                                    </select>
                                </div>
                            )}
                            
                            <div className="mt-auto">
                                {enrolledCourseIds.includes(course.id) ? (
                                    <div className="mt-4 bg-purple-50 dark:bg-gray-700 p-4 rounded-lg text-center">
                                        {/* Dynamic name check is handled in the course view page, here it's generic until clicked */}
                                        <div className="mb-3">
                                            <p className="font-semibold text-gray-800 dark:text-gray-200">Enrolled</p>
                                        </div>
                                        <Link to={`/faculty-course/${course.id}`} className="mt-2 w-full inline-block py-2 px-4 bg-indigo-600 text-white rounded-lg font-semibold text-sm hover:bg-indigo-700 transition-colors">
                                            Go to Course
                                        </Link>
                                    </div>
                                ) : (
                                    <button onClick={() => handleEnroll(course)} className="w-full py-2 px-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-semibold hover:from-purple-600 hover:to-pink-600 transition-all duration-300 shadow-lg">
                                        Enroll Now
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default LearnWithFacultyPage;