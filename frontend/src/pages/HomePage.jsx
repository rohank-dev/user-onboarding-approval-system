import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircleIcon,
  ClockIcon,
  ShieldCheckIcon,
  UsersIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

const HomePage = () => {
  const { isAuthenticated, user, isAdmin } = useAuth();

  const features = [
    {
      name: 'Secure Registration',
      description: 'Register with email verification and strong password requirements.',
      icon: ShieldCheckIcon,
      color: 'text-blue-600'
    },
    {
      name: 'Admin Approval',
      description: 'All registrations are reviewed by administrators for security.',
      icon: CheckCircleIcon,
      color: 'text-green-600'
    },
    {
      name: 'Real-time Status',
      description: 'Track your registration status in real-time through your dashboard.',
      icon: ClockIcon,
      color: 'text-yellow-600'
    },
    {
      name: 'User Management',
      description: 'Comprehensive user management for administrators.',
      icon: UsersIcon,
      color: 'text-purple-600'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 justify-between">
            <div className="flex items-center">
              <Link to="/" className="flex-shrink-0">
                <h1 className="text-xl font-bold text-gray-900">
                  User Onboarding System
                </h1>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <>
                  {isAdmin() ? (
                    <Link
                      to="/admin/dashboard"
                      className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                    >
                      Admin Dashboard
                    </Link>
                  ) : (
                    <Link
                      to="/dashboard"
                      className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                    >
                      Dashboard
                    </Link>
                  )}
                  <span className="text-sm text-gray-500">
                    Welcome, {user?.firstName || user?.username}
                  </span>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="bg-primary-600 text-white hover:bg-primary-700 px-4 py-2 rounded-md text-sm font-medium"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative bg-white">
        <div className="mx-auto max-w-7xl lg:flex lg:justify-between lg:px-8 xl:justify-end">
          <div className="lg:flex lg:w-1/2 lg:shrink lg:grow-0 xl:absolute xl:inset-y-0 xl:right-1/2 xl:w-1/2">
            <div className="relative h-80 lg:-ml-8 lg:h-auto lg:w-full lg:grow xl:ml-0">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-500 to-primary-700"></div>
            </div>
          </div>
          <div className="px-6 lg:contents">
            <div className="mx-auto max-w-2xl pb-24 pt-16 sm:pb-32 sm:pt-20 lg:ml-8 lg:mr-0 lg:w-full lg:max-w-lg lg:flex-none lg:pt-32 xl:w-1/2">
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                Secure User Onboarding
              </h1>
              <p className="mt-6 text-xl leading-8 text-gray-600">
                A comprehensive user registration and approval system with admin oversight, 
                ensuring secure and controlled access to your platform.
              </p>
              <div className="mt-10 flex items-center gap-x-6">
                {!isAuthenticated ? (
                  <>
                    <Link
                      to="/register"
                      className="rounded-md bg-primary-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                    >
                      Get Started
                    </Link>
                    <Link
                      to="/login"
                      className="text-sm font-semibold leading-6 text-gray-900 hover:text-gray-700"
                    >
                      Sign in <ArrowRightIcon className="inline h-4 w-4 ml-1" />
                    </Link>
                  </>
                ) : (
                  <Link
                    to={isAdmin() ? "/admin/dashboard" : "/dashboard"}
                    className="rounded-md bg-primary-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    Go to Dashboard
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-gray-50 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:text-center">
            <h2 className="text-base font-semibold leading-7 text-primary-600">
              Secure & Reliable
            </h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Everything you need for user onboarding
            </p>
            <p className="mt-6 text-lg leading-8 text-gray-600">
              Our platform provides a complete solution for managing user registrations with 
              administrator approval workflows, real-time status tracking, and robust security features.
            </p>
          </div>
          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
            <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-2">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.name} className="flex flex-col">
                    <dt className="flex items-center gap-x-3 text-base font-semibold leading-7 text-gray-900">
                      <Icon className={`h-5 w-5 flex-none ${feature.color}`} aria-hidden="true" />
                      {feature.name}
                    </dt>
                    <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-gray-600">
                      <p className="flex-auto">{feature.description}</p>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </div>

      {/* How it Works Section */}
      <div className="bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              How it works
            </h2>
            <p className="mt-6 text-lg leading-8 text-gray-600">
              Simple three-step process to get you started
            </p>
          </div>
          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
            <div className="grid max-w-xl grid-cols-1 gap-y-16 lg:max-w-none lg:grid-cols-3 lg:gap-x-8">
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                  <span className="text-xl font-bold text-primary-600">1</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-gray-900">Register</h3>
                <p className="mt-2 text-base text-gray-600">
                  Create your account with a secure email and password
                </p>
              </div>
              
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100">
                  <span className="text-xl font-bold text-yellow-600">2</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-gray-900">Wait for Review</h3>
                <p className="mt-2 text-base text-gray-600">
                  Your registration will be reviewed by our administrators
                </p>
              </div>
              
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <span className="text-xl font-bold text-green-600">3</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-gray-900">Get Access</h3>
                <p className="mt-2 text-base text-gray-600">
                  Once approved, you'll have full access to the platform
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      {!isAuthenticated && (
        <div className="bg-primary-700">
          <div className="px-6 py-24 sm:px-6 sm:py-32 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Ready to get started?
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-primary-200">
                Join our platform today and experience secure, administrator-approved user onboarding.
              </p>
              <div className="mt-10 flex items-center justify-center gap-x-6">
                <Link
                  to="/register"
                  className="rounded-md bg-white px-3.5 py-2.5 text-sm font-semibold text-primary-600 shadow-sm hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Register Now
                </Link>
                <Link
                  to="/status"
                  className="text-sm font-semibold leading-6 text-white hover:text-primary-100"
                >
                  Check Status <ArrowRightIcon className="inline h-4 w-4 ml-1" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white">
        <div className="mx-auto max-w-7xl px-6 py-12 md:flex md:items-center md:justify-between lg:px-8">
          <div className="flex justify-center space-x-6 md:order-2">
            <Link to="/status" className="text-gray-400 hover:text-gray-500">
              Check Status
            </Link>
          </div>
          <div className="mt-8 md:order-1 md:mt-0">
            <p className="text-center text-xs leading-5 text-gray-500">
              &copy; 2024 User Onboarding System. Built with security and reliability in mind.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;