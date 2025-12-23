import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { SKILLS, COURSE_DATA } from '../constants';

const TeachPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [teachSkill, setTeachSkill] = useState('');
  const [coins, setCoins] = useState<number>(0);
  const [duration, setDuration] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [requestStatus, setRequestStatus] = useState<{ learner: string; skill: string } | null>(null);
  const [interestedLearners, setInterestedLearners] = useState<any[]>([]);

  useEffect(() => {
    // Check if user is already registered as teacher
    const storedTeacher = localStorage.getItem('skillhive_teacherData');
    if (storedTeacher) {
      const data = JSON.parse(storedTeacher);
      if (data.name === user?.name) {
        setIsRegistered(true);
        setTeachSkill(data.skill);
        setCoins(data.coins);
        setDuration(data.duration);
      }
    }

    // Check if a learner has accepted (Legacy flow check)
    const acceptedData = localStorage.getItem('skillhive_acceptedData');
    if (acceptedData) {
      const data = JSON.parse(acceptedData);
      if (data.teacher.name === user?.name) {
        setRequestStatus(data.learner);
      }
    }
  }, [user]);

  // Poll for interested learners matching the skill
  useEffect(() => {
    if (isRegistered && teachSkill) {
      const fetchLearners = () => {
        const allLearners = JSON.parse(localStorage.getItem('skillhive_learnersList') || '[]');
        const matching = allLearners.filter((l: any) => l.skill === teachSkill);
        setInterestedLearners(matching);
      };
      
      fetchLearners();
      const interval = setInterval(fetchLearners, 2000);
      return () => clearInterval(interval);
    }
  }, [isRegistered, teachSkill]);

  const handleSkillChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const skill = e.target.value;
      setTeachSkill(skill);
      if(COURSE_DATA[skill]) {
          setCoins(COURSE_DATA[skill].coins);
          if(!duration) setDuration(COURSE_DATA[skill].duration);
      } else {
          setCoins(0);
      }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    const finalCoins = COURSE_DATA[teachSkill]?.coins || 10;
    const teacherData = {
      name: user.name,
      skill: teachSkill,
      coins: finalCoins,
      duration
    };
    
    localStorage.setItem('skillhive_teacherData', JSON.stringify(teacherData));
    setIsRegistered(true);
    setCoins(finalCoins);
    alert('You are now registered as a teacher!');
  };

  const handleRemoveListing = () => {
    localStorage.removeItem('skillhive_teacherData');
    setIsRegistered(false);
    setTeachSkill('');
    setCoins(0);
    setDuration('');
    setInterestedLearners([]);
  };

  const handleAcceptLearner = (learner: any) => {
      const sessionData = {
          teacher: { name: user?.name, skill: teachSkill, coins: coins, duration: duration },
          learner: learner,
          videos: [],
          assessments: []
      };
      localStorage.setItem('skillhive_acceptedData', JSON.stringify(sessionData));
      
      const allLearners = JSON.parse(localStorage.getItem('skillhive_learnersList') || '[]');
      const updatedLearners = allLearners.filter((l: any) => l.name !== learner.name || l.skill !== learner.skill);
      localStorage.setItem('skillhive_learnersList', JSON.stringify(updatedLearners));
      
      setRequestStatus(learner);
      setInterestedLearners(prev => prev.filter(l => l.name !== learner.name));
      
      alert(`Accepted ${learner.name}! You can now go to the Live Class.`);
  };
  
  const handleGoToClass = () => {
      navigate('/live-class');
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-6 text-center">
            👩‍🏫 Peer Teaching
        </h1>
        
        {requestStatus ? (
             <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-6 mb-6 rounded shadow-md text-center">
                <p className="font-bold text-2xl mb-2">🎉 Peer Class Confirmed!</p>
                <p className="text-lg mb-4">Student <strong>{requestStatus.name || requestStatus.learner}</strong> has been accepted for your <strong>{teachSkill}</strong> class.</p>
                <div className="flex justify-center">
                    <button onClick={handleGoToClass} className="py-3 px-8 bg-green-600 text-white font-bold rounded-full hover:bg-green-700 transition shadow-lg transform hover:scale-105">
                        <i className="fas fa-video mr-2"></i> Go to Live Class
                    </button>
                </div>
             </div>
        ) : isRegistered ? (
          <div className="space-y-8">
             <div className="text-center p-6 bg-purple-50 dark:bg-gray-700 rounded-xl border border-purple-100 dark:border-gray-600">
                 <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-check text-2xl text-green-500"></i>
                 </div>
                 <h3 className="text-xl font-bold text-gray-800 dark:text-white">You are Listed!</h3>
                 <p className="text-gray-600 dark:text-gray-300">
                     Teaching <strong>{teachSkill}</strong> for <strong>{coins} coins</strong>. Duration: {duration}
                 </p>
                 <button onClick={handleRemoveListing} className="mt-4 text-sm text-red-500 hover:text-red-700 font-semibold underline">
                     Cancel Listing
                 </button>
             </div>
             
             <div>
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-4 border-b pb-2 dark:border-gray-700">Student Requests</h3>
                {interestedLearners.length > 0 ? (
                    <div className="space-y-4">
                        {interestedLearners.map((learner, idx) => (
                            <div key={idx} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-4 rounded-lg shadow flex flex-col sm:flex-row justify-between items-center gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xl">
                                        {learner.name.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800 dark:text-white text-lg">{learner.name}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Wants to learn {learner.skill}</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleAcceptLearner(learner)}
                                    className="py-2 px-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg hover:from-purple-600 hover:to-pink-600 transition shadow-md whitespace-nowrap"
                                >
                                    Accept Student
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-10 bg-gray-50 dark:bg-gray-900 rounded-lg dashed-border border-2 border-gray-300 dark:border-gray-700 border-dashed">
                        <i className="fas fa-user-clock text-4xl text-gray-400 mb-2"></i>
                        <p className="text-gray-500 dark:text-gray-400">Waiting for students to request {teachSkill}...</p>
                    </div>
                )}
             </div>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-6">
            <p className="text-gray-600 dark:text-gray-400 text-center mb-4">
                Register yourself as a teacher. Students will appear below when they request your skill.
            </p>

            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Select Skill to Teach</label>
              <div className="flex items-center gap-4">
                  <select value={teachSkill} onChange={handleSkillChange} required className="flex-1 p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 dark:bg-gray-700">
                    <option value="">-- Select Skill --</option>
                    {SKILLS.map(skill => <option key={skill} value={skill}>{skill}</option>)}
                  </select>
                  {teachSkill && (
                      <div className="bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-4 py-3 rounded-lg font-bold whitespace-nowrap border border-purple-200 dark:border-purple-800">
                          {coins} Coins 💰
                      </div>
                  )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Course Duration</label>
              <input type="text" value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g., 3 Days, 1 Week" required className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 dark:bg-gray-700" />
            </div>

            <button type="submit" className="w-full py-3 px-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-semibold text-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-300 shadow-lg">
                Register as Teacher
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default TeachPage;