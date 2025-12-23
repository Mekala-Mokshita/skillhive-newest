import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const LoginPage: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher' | null>(null);
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  // OTP State
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);

  const navigate = useNavigate();
  const { login, signup, logout } = useAuth();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLogin) {
      if (login(email)) {
        // Optional: Check if the role matches
        const currentUser = JSON.parse(localStorage.getItem('skillhive_user') || '{}');
        if (currentUser.role && currentUser.role !== selectedRole) {
            setError(`This account is registered as a ${currentUser.role}. Please use the ${currentUser.role} login.`);
            logout();
            return;
        }
        
        if (selectedRole === 'teacher') {
            // Teacher Login: Trigger OTP Verification
            const newOtp = Math.floor(1000 + Math.random() * 9000).toString();
            setGeneratedOtp(newOtp);
            setShowOtpModal(true);
        } else {
            // Student Login: Go directly to home
            navigate('/home');
        }
      } else {
        setError('Invalid credentials or user does not exist.');
      }
    } else {
      if(!selectedRole) return;
      
      if (signup(name, email, selectedRole)) {
        if (selectedRole === 'teacher') {
            // Teachers skip the free trial/plan selection page
            navigate('/interests');
        } else {
            navigate('/freetrial');
        }
      } else {
        setError('User with this email already exists.');
      }
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
      e.preventDefault();
      if (otp === generatedOtp) {
          navigate('/home');
      } else {
          setError('Invalid OTP. Please try again.');
      }
  };

  const handleRoleSelect = (role: 'student' | 'teacher') => {
      setSelectedRole(role);
      setIsLogin(true); // Default to login
      setError('');
      setName('');
      setEmail('');
      setPassword('');
      setShowOtpModal(false);
      setOtp('');
  };

  if (!selectedRole) {
      return (
        <div className="min-h-screen bg-[#111827] flex items-center justify-center p-4 font-sans">
            <div className="max-w-4xl w-full">
                <div className="text-center mb-12">
                     <div className="inline-flex items-center text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 mb-4">
                        <i className="fas fa-graduation-cap mr-3 text-5xl text-pink-500"></i>
                        SkillHive
                    </div>
                    <h2 className="text-2xl text-gray-300">Choose your path to get started</h2>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Student Card */}
                    <button 
                        onClick={() => handleRoleSelect('student')}
                        className="bg-[#1F2937] p-8 rounded-2xl border-2 border-transparent hover:border-purple-500 transition-all duration-300 group text-center hover:shadow-[0_0_30px_rgba(168,85,247,0.3)]"
                    >
                        <div className="w-24 h-24 bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                            <i className="fas fa-user-graduate text-4xl text-purple-400"></i>
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">I am a Student</h3>
                        <p className="text-gray-400">Join to learn new skills, take exams, and build your career.</p>
                    </button>

                    {/* Teacher Card */}
                    <button 
                        onClick={() => handleRoleSelect('teacher')}
                        className="bg-[#1F2937] p-8 rounded-2xl border-2 border-transparent hover:border-pink-500 transition-all duration-300 group text-center hover:shadow-[0_0_30px_rgba(236,72,153,0.3)]"
                    >
                        <div className="w-24 h-24 bg-pink-900/30 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                            <i className="fas fa-chalkboard-teacher text-4xl text-pink-400"></i>
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">I am a Teacher</h3>
                        <p className="text-gray-400">Join to teach, mentor students, and earn coins.</p>
                    </button>
                </div>
                
                 <div className="mt-12 text-center">
                    <Link to="/" className="text-gray-500 hover:text-white transition-colors">
                        <i className="fas fa-arrow-left mr-2"></i> Back to Start
                    </Link>
                </div>
            </div>
        </div>
      );
  }

  return (
    <div className="min-h-screen bg-[#111827] flex items-center justify-center p-4 font-sans relative">
      
      {/* Teacher OTP Modal */}
      {showOtpModal && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-2xl max-w-sm w-full animate-fade-in-down">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-4 text-center">Teacher Verification</h3>
                <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-6" role="alert">
                    <p className="font-bold">OTP Sent!</p>
                    <p className="text-sm mt-1">Your verification code is: <span className="text-2xl font-mono block text-center mt-2 font-bold tracking-wider">{generatedOtp}</span></p>
                </div>
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <input 
                        type="text" 
                        value={otp} 
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="Enter 4-digit OTP"
                        className="w-full p-4 text-center text-xl tracking-widest border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white"
                        maxLength={4}
                        autoFocus
                    />
                    {error && <p className="text-red-500 text-center text-sm">{error}</p>}
                    <button type="submit" className="w-full py-3 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition shadow-lg">
                        Verify & Login
                    </button>
                    <button 
                        type="button" 
                        onClick={() => { setShowOtpModal(false); logout(); }} 
                        className="w-full py-2 text-gray-500 hover:text-gray-700 dark:text-gray-400"
                    >
                        Cancel
                    </button>
                </form>
            </div>
        </div>
      )}

      <div className="max-w-md w-full bg-[#1F2937] rounded-xl p-8 shadow-2xl relative">
        <button 
            onClick={() => setSelectedRole(null)}
            className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors"
        >
            <i className="fas fa-arrow-left mr-1"></i> Back
        </button>

        {/* Logo and Title */}
        <div className="text-center mb-8 mt-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 bg-gray-800">
                <i className={`fas ${selectedRole === 'student' ? 'fa-user-graduate text-purple-500' : 'fa-chalkboard-teacher text-pink-500'} text-3xl`}></i>
            </div>
            <h2 className="text-3xl font-bold text-white mb-1 capitalize">{selectedRole} Portal</h2>
            <p className="text-gray-400 text-sm">{isLogin ? 'Sign in to continue' : 'Create your account'}</p>
        </div>
        
        {/* Tabs */}
        <div className="flex w-full mb-8 relative bg-gray-900 rounded-lg p-1">
          <button 
            onClick={() => setIsLogin(true)} 
            className={`flex-1 py-2 text-center font-semibold text-sm rounded-md transition-all duration-300 ${isLogin ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-white'}`}
          >
            Login
          </button>
          <button 
            onClick={() => setIsLogin(false)} 
            className={`flex-1 py-2 text-center font-semibold text-sm rounded-md transition-all duration-300 ${!isLogin ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-white'}`}
          >
            Sign Up
          </button>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {!isLogin && (
            <div>
              <label className="text-sm font-bold text-gray-300 block mb-2">Name</label>
              <input 
                  type="text" 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  required={!isLogin} 
                  placeholder="Enter your full name"
                  className="w-full p-3 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-gray-500 transition-colors" 
              />
            </div>
          )}

          <div>
            <label className="text-sm font-bold text-gray-300 block mb-2">Email</label>
            <input 
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                required 
                placeholder="name@example.com"
                className="w-full p-3 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-gray-500 transition-colors" 
            />
          </div>

          <div>
            <label className="text-sm font-bold text-gray-300 block mb-2">Password</label>
            <input 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
                placeholder="••••••••"
                className="w-full p-3 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-gray-500 transition-colors" 
            />
          </div>

          {isLogin && (
            <div className="text-right">
                <Link to="/reset-password" state={{email}} className="text-sm text-purple-400 hover:text-purple-300 transition-colors">Forgot Password?</Link>
            </div>
          )}
          
          {error && <div className="p-3 rounded bg-red-900/30 border border-red-800 text-red-300 text-sm text-center">{error}</div>}

          <button 
            type="submit" 
            className={`w-full py-3 mt-2 text-white font-bold rounded-lg text-lg hover:opacity-90 transition-all shadow-lg bg-gradient-to-r ${selectedRole === 'student' ? 'from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500' : 'from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500'}`}
          >
            {isLogin ? 'Login' : 'Create Account'}
          </button>
        </form>
      </div>
      <style>{`
        @keyframes fade-in-down {
          0% { opacity: 0; transform: translateY(-20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-down { animation: fade-in-down 0.4s ease-out; }
      `}</style>
    </div>
  );
};

export default LoginPage;