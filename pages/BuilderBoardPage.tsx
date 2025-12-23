import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useCoins } from '../hooks/useCoins';
import { Project } from '../types';

const COIN_MAP: { [key: string]: number } = {
  'Frontend': 100,
  'Backend & Database': 170,
  'Full Stack': 200,
};
const MIN_DESCRIPTION_LENGTH = 100;

const BuilderBoardPage: React.FC = () => {
  const { user } = useAuth();
  const { totalCoins, addCoins, spendCoins } = useCoins();

  const [view, setView] = useState<'post' | 'find' | 'upload'>('post');
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [message, setMessage] = useState<string>('');

  // Form state
  const [posterName, setPosterName] = useState(user?.name || '');
  const [posterEmail, setPosterEmail] = useState(user?.email || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ideaDocument, setIdeaDocument] = useState<File | null>(null);
  const [timeLimit, setTimeLimit] = useState('');
  const [appType, setAppType] = useState('');
  const [type, setType] = useState<'Frontend' | 'Backend & Database' | 'Full Stack' | ''>('');
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);

  useEffect(() => {
    try {
      const storedProjects = JSON.parse(localStorage.getItem('skillHiveProjects') || '[]');
      setProjects(storedProjects);
      const projectToBuild = JSON.parse(localStorage.getItem('currentProjectToBuild') || 'null');
      if (projectToBuild) {
        setCurrentProject(projectToBuild);
        setView('upload');
      }
    } catch (error) {
      console.error("Failed to parse projects from localStorage", error);
    }
  }, []);

  const handlePostProject = (e: React.FormEvent) => {
    e.preventDefault();
    const offerCoins = COIN_MAP[type] || 0;

    if (description.length < MIN_DESCRIPTION_LENGTH) {
      setMessage(`❌ Description must be at least ${MIN_DESCRIPTION_LENGTH} characters long.`);
      return;
    }
    if (!timeLimit || !appType || !type) {
      setMessage("❌ Please complete all required fields (Time Limit, App Type, and Component selection).");
      return;
    }
    if (offerCoins > totalCoins) {
      setMessage(`❌ Not enough coins! You need ${offerCoins} but only have ${totalCoins}.`);
      return;
    }
    
    if (spendCoins(offerCoins)) {
        const newProject: Project = {
            id: Date.now(),
            posterName,
            posterEmail,
            title,
            description,
            timeLimit,
            appType,
            type,
            offerCoins,
            ideaDocument: ideaDocument?.name,
        };

        const updatedProjects = [newProject, ...projects];
        setProjects(updatedProjects);
        localStorage.setItem('skillHiveProjects', JSON.stringify(updatedProjects));

        setMessage(`✅ Project "${title}" posted successfully! ${offerCoins} coins deducted.`);
        // Reset form
        setTitle(''); setDescription(''); setIdeaDocument(null); setTimeLimit(''); setAppType(''); setType('');
    } else {
        setMessage(`❌ Coin deduction failed. Please try again.`);
    }
  };
  
  const handleApplyToProject = (projectId: number) => {
      const projectToApply = projects.find(p => p.id === projectId);
      if (!projectToApply) {
          setMessage("Project not found or already accepted!");
          return;
      }

      const remainingProjects = projects.filter(p => p.id !== projectId);
      setProjects(remainingProjects);
      localStorage.setItem('skillHiveProjects', JSON.stringify(remainingProjects));
      
      setCurrentProject(projectToApply);
      localStorage.setItem('currentProjectToBuild', JSON.stringify(projectToApply));
      
      setView('upload');
      setMessage(`🎉 Accepted Project: "${projectToApply.title}". Start building!`);
  };

  const handleSubmitProject = () => {
      if (!submissionFile) {
        setMessage("Please upload a file before submitting!");
        return;
      }
      if (!currentProject) {
        setMessage("Submission failed: Project details missing.");
        return;
      }
      
      addCoins(currentProject.offerCoins, 'app');
      setMessage(`✅ Project submitted successfully! You earned ${currentProject.offerCoins} coins!`);
      
      setCurrentProject(null);
      localStorage.removeItem('currentProjectToBuild');
      setSubmissionFile(null);
      setView('find');
  }

  const offerCoinsDisplay = COIN_MAP[type] || 0;

  return (
    <div className="max-w-4xl mx-auto">
      {message && (
        <>
          <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-40" onClick={() => setMessage('')}></div>
          <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-gray-800 p-6 md:p-8 rounded-xl shadow-2xl z-50 border-2 border-purple-500 w-11/12 max-w-sm">
            <p className="font-bold text-lg text-gray-800 dark:text-gray-200 mb-4 text-center">{message}</p>
            <button onClick={() => setMessage('')} className="w-full py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg hover:opacity-90 transition duration-200">OK</button>
          </div>
        </>
      )}

      <h1 className="text-3xl font-extrabold text-gray-800 dark:text-white text-center mb-6">SkillHive Builder Board</h1>
      <p className="text-center text-gray-600 dark:text-gray-400 mb-8">Post an idea for builders to execute, or accept a project to earn coins!</p>

      {view !== 'upload' && (
          <nav className="flex justify-center gap-4 mb-8">
            <button 
                onClick={() => setView('post')}
                className={`py-2 px-6 rounded-full font-semibold shadow-md transition duration-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${view === 'post' ? 'bg-purple-600 text-white' : 'text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800'}`}
            >
                Post Project
            </button>
            <button 
                onClick={() => setView('find')}
                className={`py-2 px-6 rounded-full font-semibold shadow-md transition duration-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${view === 'find' ? 'bg-purple-600 text-white' : 'text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800'}`}
            >
                Find Project Requests
            </button>
          </nav>
      )}

      <div>
        {view === 'post' && (
          <section className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl transition duration-500">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 text-center">Post Your App Idea</h2>
            <form onSubmit={handlePostProject} className="space-y-4">
              <label className="block text-black dark:text-gray-300 font-semibold">Your Name:</label>
              <input type="text" value={posterName} onChange={e => setPosterName(e.target.value)} placeholder="Enter your name" className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring focus:ring-purple-300 bg-gray-50 dark:bg-gray-700" required />
              
              <label className="block text-black dark:text-gray-300 font-semibold">Your Email:</label>
              <input type="email" value={posterEmail} onChange={e => setPosterEmail(e.target.value)} placeholder="Enter your contact email" className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring focus:ring-purple-300 bg-gray-50 dark:bg-gray-700" required />
              
              <label className="block text-black dark:text-gray-300 font-semibold">Project Title:</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Simple E-commerce Backend API" className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring focus:ring-purple-300 bg-gray-50 dark:bg-gray-700" required />
              
              <label className="block text-black dark:text-gray-300 font-semibold">Detailed Description:</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder={`Describe the app, its features... (min ${MIN_DESCRIPTION_LENGTH} characters)`} className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring focus:ring-purple-300 h-32 bg-gray-50 dark:bg-gray-700" required></textarea>
              
              <label className="block text-black dark:text-gray-300 font-semibold">Idea Document (Optional):</label>
              <input type="file" onChange={e => setIdeaDocument(e.target.files ? e.target.files[0] : null)} accept=".pdf,.doc,.docx,.txt" className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-500" />

              <label className="block text-black dark:text-gray-300 font-semibold">Time Limit:</label>
              <input type="text" value={timeLimit} onChange={e => setTimeLimit(e.target.value)} placeholder="e.g., 7 days or 2 weeks" className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring focus:ring-purple-300 bg-gray-50 dark:bg-gray-700" required />

              <label className="block text-black dark:text-gray-300 font-semibold">Application Type:</label>
              <select value={appType} onChange={e => setAppType(e.target.value)} required className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring focus:ring-purple-300 appearance-none bg-white dark:bg-gray-700">
                <option value="">Select Application Type</option>
                <option value="Web Application">Web Application</option>
                <option value="Mobile Application">Mobile Application</option>
                <option value="Desktop Application">Desktop Application</option>
                <option value="Game">Game</option>
              </select>
              
              <label className="block text-black dark:text-gray-300 font-semibold">Component(s) to be built:</label>
              <select value={type} onChange={e => setType(e.target.value as any)} required className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring focus:ring-purple-300 appearance-none bg-white dark:bg-gray-700">
                <option value="">Select required parts</option>
                <option value="Frontend">Frontend Only (100 Coins)</option>
                <option value="Backend & Database">Backend and Database (170 Coins)</option>
                <option value="Full Stack">Full Stack (200 Coins)</option>
              </select>

              <div className="bg-purple-50 dark:bg-gray-700 p-3 rounded-xl border border-purple-200 dark:border-gray-600 text-gray-800 dark:text-gray-200 font-medium flex justify-between items-center">
                  <span>Coins to be Deducted:</span> 
                  <span className="text-xl font-extrabold text-purple-600 dark:text-purple-400">{offerCoinsDisplay} 💰</span>
              </div>

              <button type="submit" className="w-full py-3 bg-purple-700 text-white font-bold rounded-lg shadow-md hover:bg-purple-800 transition duration-300 mt-6">
                Submit Project Request
              </button>
            </form>
          </section>
        )}

        {view === 'find' && (
          <section>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 text-center">Available Requests</h2>
            <div className="space-y-4">
              {projects.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 p-8 bg-white dark:bg-gray-800 rounded-xl shadow-md">No project requests are available.</p>
              ) : (
                projects.map(p => (
                  <div key={p.id} className="bg-white dark:bg-gray-800 p-6 border-l-4 border-pink-400 rounded-xl shadow-md transition duration-300 hover:shadow-lg">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{p.title}</h3>
                    <p className="text-xs text-gray-400 mb-1">Posted by: <span className="font-semibold text-gray-600 dark:text-gray-300">{p.posterName}</span></p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">Contact: <a href={`mailto:${p.posterEmail}`} className="text-purple-600 hover:underline font-medium">{p.posterEmail}</a></p>
                    <p className="text-xs mb-3">{p.ideaDocument ? <span className="text-green-600">Doc Attached: {p.ideaDocument}</span> : <span className="text-gray-500">No document attached</span>}</p>
                    
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">Time Limit: <span className="text-red-500 font-extrabold">{p.timeLimit}</span></p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">Application Type: <span className="text-purple-600 dark:text-purple-400">{p.appType}</span></p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Component(s) Required: <span className="text-purple-600 dark:text-purple-400">{p.type}</span></p>
                    <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm">{p.description.substring(0, 150)}...</p>
                    
                    <div className="flex justify-between items-center mt-4">
                      <span className="text-2xl font-extrabold text-green-600">{p.offerCoins} 💰</span>
                      <button onClick={() => handleApplyToProject(p.id)} className="py-2 px-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-md hover:opacity-90 transition duration-300">
                        Accept to Build
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {view === 'upload' && currentProject && (
          <section>
            <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl text-center">
              <h2 className="text-2xl font-bold text-purple-600 dark:text-purple-400 mb-4">Project Submission</h2>
              <p className="mb-4 text-gray-600 dark:text-gray-300">You are about to complete the following project. Upon submission, you will receive the offered coins.</p>
              
              <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg mb-6 border border-gray-200 dark:border-gray-600">
                <p className="text-lg font-bold text-gray-700 dark:text-gray-200 mb-1">Project: <span className="text-purple-600 dark:text-purple-400">{currentProject.title}</span></p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Required: <span className="font-semibold">{currentProject.type}</span></p>
              </div>

              <p className="text-lg font-medium text-gray-700 dark:text-gray-200 mb-2">Upload your completed code file (e.g., .zip):</p>
              <input type="file" onChange={e => setSubmissionFile(e.target.files ? e.target.files[0] : null)} accept=".zip,.tar,.rar,.7z" className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 mb-6 text-gray-500" />
              
              <button onClick={handleSubmitProject} className="w-full py-3 bg-green-500 text-white font-bold rounded-lg shadow-md hover:bg-green-600 transition duration-300">
                Final Submission & Earn Coins
              </button>
              
              <div className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 p-3 rounded-lg mt-6 text-sm space-y-2 text-left">
                <p>⚠️ The project will be marked complete and removed from the board.</p>
                <p>⚠️ If you don't complete this work on time, you must pay double the offered coins back to the user.</p>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default BuilderBoardPage;