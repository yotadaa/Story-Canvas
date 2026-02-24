import React from 'react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
    // Dummy projects for now
    const projects = [
        { id: 1, title: 'The Silent Echo', lastModified: '2 days ago' },
        { id: 2, title: 'Project Nebula', lastModified: '1 hour ago' },
    ];

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <header className="bg-white px-6 py-4 shadow-sm">
                <h1 className="text-2xl font-bold text-gray-800">Writing Assistant</h1>
            </header>

            <main className="flex-1 w-full max-w-5xl mx-auto p-6">
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-xl font-semibold text-gray-700">Your Projects</h2>
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded shadow transition-colors">
                        + New Project
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map((project) => (
                        <Link key={project.id} to={`/project/${project.id}`} className="block">
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-400 transition-all cursor-pointer">
                                <h3 className="text-lg font-bold text-gray-800 mb-2 truncate">{project.title}</h3>
                                <p className="text-sm text-gray-500">Last edited: {project.lastModified}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
