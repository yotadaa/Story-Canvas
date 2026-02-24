import React from 'react';
import { ReactFlowProvider } from 'reactflow';
import { useParams, Link } from 'react-router-dom';
import Canvas from '../components/Canvas';

const ProjectWorkspace = () => {
    const { projectId } = useParams();

    return (
        <div className="h-screen w-screen bg-gray-50 flex flex-col">
            <header className="bg-white px-6 py-4 shadow-sm z-10 flex justify-between items-center">
                <h1 className="text-xl font-bold text-gray-800">
                    <Link to="/" className="text-gray-500 hover:text-blue-600 mr-2">
                        ← Home
                    </Link>
                    Project #{projectId}
                </h1>
                <div className="flex gap-3">
                    <button className="text-gray-600 hover:text-gray-900 px-3 py-1 rounded">
                        Share
                    </button>
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded shadow">
                        Export
                    </button>
                </div>
            </header>

            <main className="flex-1 w-full relative">
                <ReactFlowProvider>
                    <Canvas />
                </ReactFlowProvider>
            </main>
        </div>
    );
};

export default ProjectWorkspace;
