import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import toast from 'react-hot-toast';
import { 
  ClockIcon, 
  CheckCircleIcon, 
  XCircleIcon,
  ExclamationTriangleIcon,
  UserIcon,
  CalendarDaysIcon,
  EnvelopeIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/api';
import { formatDistanceToNow } from 'date-fns';

const UserStatusPage = () => {
  const { user, isAuthenticated, getUserStatus } = useAuth();
  const [statusData, setStatusData] = useState(null);

  // Query for user status (for non-authenticated users)
  const { data, isLoading, error, refetch } = useQuery(
    'userStatus',
    getUserStatus,
    {
      enabled: isAuthenticated,
      retry: 1,
      onError: (error) => {
        console.error('Error fetching status:', error);
        toast.error('Failed to fetch status');
      }
    }
  );

  useEffect(() => {
    if (data) {
      setStatusData(data);
    } else if (user) {
      setStatusData(user);
    }
  }, [data, user]);

  const getStatusInfo = (status) => {
    switch (status) {
      case 'PENDING':
        return {
          icon: ClockIcon,
          color: 'text-warning-600',
          bgColor: 'bg-warning-50',
          borderColor: 'border-warning-200',
          title: 'Pending Approval',
          description: 'Your account is awaiting approval from an administrator.'
        };
      case 'APPROVED':
        return {
          icon: CheckCircleIcon,
          color: 'text-success-600',
          bgColor: 'bg-success-50',
          borderColor: 'border-success-200',
          title: 'Account Approved',
          description: 'Your account has been approved and is active.'
        };
      case 'REJECTED':
        return {
          icon: XCircleIcon,
          color: 'text-danger-600',
          bgColor: 'bg-danger-50',
          borderColor: 'border-danger-200',
          title: 'Application Rejected',
          description: 'Your account application was not approved.'
        };
      default:
        return {
          icon: ExclamationTriangleIcon,
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          title: 'Status Unknown',
          description: 'Unable to determine account status.'
        };
    }
  };

  if (!isAuthenticated && !statusData) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="text-center">
              <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">
                Authentication Required
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Please log in to check your account status.
              </p>
              <div className="mt-6 space-y-3">
                <Link
                  to="/login"
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  Create Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading your status...</p>
        </div>
      </div>
    );
  }

  if (error || !statusData) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="text-center">
              <XCircleIcon className="mx-auto h-12 w-12 text-red-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">
                Error Loading Status
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Unable to load your account status. Please try again.
              </p>
              <div className="mt-6">
                <button
                  onClick={() => refetch()}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusInfo(statusData.status);
  const StatusIcon = statusInfo.icon;

  return (
    <div className="min-h-screen bg-gray-50 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Account Status</h1>
          <p className="mt-2 text-gray-600">Check your onboarding application status</p>
        </div>

        {/* Status Card */}
        <div className={`bg-white overflow-hidden shadow rounded-lg border-l-4 ${statusInfo.borderColor}`}>
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-start">
              <div className={`flex-shrink-0 ${statusInfo.bgColor} rounded-lg p-3`}>
                <StatusIcon className={`h-6 w-6 ${statusInfo.color}`} />
              </div>
              <div className="ml-4 flex-1">
                <h3 className="text-lg font-medium text-gray-900">
                  {statusInfo.title}
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  {statusInfo.description}
                </p>
                
                {statusData.status === 'REJECTED' && statusData.rejectionReason && (
                  <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-800">
                      <strong>Reason:</strong> {statusData.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* User Details */}
        <div className="mt-8 bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Account Details</h3>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <UserIcon className="h-4 w-4 mr-2" />
                  Full Name
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {statusData.firstName} {statusData.lastName}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <EnvelopeIcon className="h-4 w-4 mr-2" />
                  Email
                </dt>
                <dd className="mt-1 text-sm text-gray-900">{statusData.email}</dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <CalendarDaysIcon className="h-4 w-4 mr-2" />
                  Registered
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {statusData.registeredAt ? 
                    formatDistanceToNow(new Date(statusData.registeredAt), { addSuffix: true }) :
                    'Unknown'
                  }
                </dd>
              </div>

              {statusData.approvedAt && (
                <div>
                  <dt className="text-sm font-medium text-gray-500 flex items-center">
                    <CheckCircleIcon className="h-4 w-4 mr-2" />
                    Approved
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {formatDistanceToNow(new Date(statusData.approvedAt), { addSuffix: true })}
                    {statusData.approvedBy && (
                      <span className="text-gray-500"> by {statusData.approvedBy}</span>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            Refresh Status
          </button>

          {statusData.status === 'APPROVED' ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Go to Dashboard
            </Link>
          ) : statusData.status === 'REJECTED' ? (
            <Link
              to="/register"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Apply Again
            </Link>
          ) : (
            <div className="text-center text-sm text-gray-500">
              Please wait for admin approval
            </div>
          )}

          {!isAuthenticated && (
            <Link
              to="/login"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Help Section */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            Need help? Contact us at{' '}
            <a href="mailto:support@example.com" className="text-primary-600 hover:text-primary-500">
              support@example.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default UserStatusPage;