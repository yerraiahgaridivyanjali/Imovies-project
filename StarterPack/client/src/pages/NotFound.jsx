import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Button from '../components/Button';

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#070a13] p-4 text-center">
      <div className="p-4 bg-slate-900/70 rounded-full text-rose-500 mb-6 ring-8 ring-slate-900/30 border border-slate-800">
        <AlertCircle size={48} />
      </div>
      <h1 className="text-4xl font-extrabold text-white tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-slate-400 text-sm max-w-sm mb-8 leading-relaxed">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/">
        <Button>Back to IMOVIES Home</Button>
      </Link>
    </div>
  );
};

export default NotFound;
