import React from 'react';
import { Link } from 'react-router-dom';
import { HomeIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

const NotFound = () => {
  const { isAuthenticated, isAdmin } = useAuth();

  const getDashboardLink = () => {
    if (!isAuthenticated) return '/';
    return isAdmin() ? '/admin/dashboard' : '/dashboard';
  };

  const getDashboardText = () => {
    if (!isAuthenticated) return 'Go Home';
    return isAdmin() ? 'Admin Dashboard' : 'Dashboard';
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          {/* 404 Error Display */}
          <div className="mx-auto">
            <h1 className="text-9xl font-bold text-primary-600">404</h1>
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Page not found
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Sorry, we couldn't find the page you're looking for.
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {/* Error Details */}
          <div className="space-y-6">
            <div className="rounded-md bg-yellow-50 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg
                    className="h-5 w-5 text-yellow-400"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">
                    The page you requested doesn't exist
                  </h3>
                  <div className="mt-2 text-sm text-yellow-700">
                    <p>
                      This could happen for several reasons:
                    </p>
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      <li>The URL was typed incorrectly</li>
                      <li>The page has been moved or deleted</li>
                      <li>You don't have permission to access this page</li>
                      <li>The link you clicked is broken</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Helpful Links */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Where would you like to go?
              </h3>
              
              <div className="space-y-3">
                <Link
                  to={getDashboardLink()}
                  className="w-full flex justify-center items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  <HomeIcon className="mr-2 h-4 w-4" />
                  {getDashboardText()}
                </Link>

                {!isAuthenticated && (
                  <>
                    <Link
                      to="/register"
                      className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      Create Account
                    </Link>
                    
                    <Link
                      to="/login"
                      className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      Sign In
                    </Link>
                    
                    <Link
                      to="/status"
                      className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      Check Registration Status
                    </Link>
                  </>
                )}

                {isAuthenticated && (
                  <>
                    {isAdmin() ? (
                      <>
                        <Link
                          to="/admin/pending-users"
                          className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                        >
                          Pending Users
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/status"
                          className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                        >
                          Check Status
                        </Link>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Go Back Button */}
            <div className="border-t border-gray-200 pt-6">
              <button
                onClick={() => window.history.back()}
                className="flex items-center text-sm text-primary-600 hover:text-primary-500 font-medium"
              >
                <ArrowLeftIcon className="mr-2 h-4 w-4" />
                Go back to previous page
              </button>
            </div>

            {/* Contact Support */}
            <div className="border-t border-gray-200 pt-6">
              <h4 className="text-sm font-medium text-gray-900">Still need help?</h4>
              <p className="mt-1 text-sm text-gray-500">
                If you believe you should have access to this page or continue to experience issues, 
                please contact our support team.
              </p>
              <div className="mt-2">
                <button
                  type="button"
                  className="text-sm text-primary-600 hover:text-primary-500 font-medium"
                >
                  Contact Support
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-xs text-gray-500">
          User Onboarding System • Error 404
        </p>
      </div>
    </div>
  );
};

export default NotFound;