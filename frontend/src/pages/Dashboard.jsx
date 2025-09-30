import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import {
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  UserIcon,
  EnvelopeIcon,
  CalendarDaysIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/api';
import { formatDistanceToNow } from 'date-fns';

const Dashboard = () => {
  const { user } = useAuth();

  // Fetch user status
  const { data: userStatus, isLoading, error, refetch } = useQuery(
    'userDashboardStatus',
    () => authService.getUserStatus(),
    {
      retry: 1,
      refetchInterval: 30000 // Refresh every 30 seconds
    }
  );

  const getStatusIcon = (status) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircleIcon className="h-8 w-8 text-green-500" />;
      case 'REJECTED':
        return <XCircleIcon className="h-8 w-8 text-red-500" />;
      case 'PENDING':
        return <ClockIcon className="h-8 w-8 text-yellow-500" />;
      default:
        return <ExclamationTriangleIcon className="h-8 w-8 text-gray-500" />;
    }
  };

  const getStatusMessage = (status) => {
    switch (status) {
      case 'APPROVED':
        return {
          title: 'Registration Approved',
          message: 'Congratulations! Your registration has been approved. You now have full access to the system.',
          bgColor: 'bg-green-50',
          textColor: 'text-green-700',
          borderColor: 'border-green-200'
        };
      case 'REJECTED':
        return {
          title: 'Registration Rejected',
          message: userStatus?.rejectionReason 
            ? `Your registration was rejected. Reason: ${userStatus.rejectionReason}`
            : 'Your registration has been rejected. Please contact support for more information.',
          bgColor: 'bg-red-50',
          textColor: 'text-red-700',
          borderColor: 'border-red-200'
        };
      case 'PENDING':
        return {
          title: 'Registration Under Review',
          message: 'Your registration is currently being reviewed by our administrators. We\'ll notify you once a decision has been made.',
          bgColor: 'bg-yellow-50',
          textColor: 'text-yellow-700',
          borderColor: 'border-yellow-200'
        };
      default:
        return {
          title: 'Status Unknown',
          message: 'Unable to determine your current status. Please contact support.',
          bgColor: 'bg-gray-50',
          textColor: 'text-gray-700',
          borderColor: 'border-gray-200'
        };
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusMessage(userStatus?.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
          Welcome, {user?.firstName || user?.username}!
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Here's your current status and account information
        </p>
      </div>

      {/* Status Card */}
      <div className={`rounded-lg border ${statusInfo.borderColor} ${statusInfo.bgColor} p-6 shadow-sm`}>
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            {getStatusIcon(userStatus?.status)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className={`text-lg font-medium ${statusInfo.textColor}`}>
              {statusInfo.title}
            </h3>
            <p className={`mt-1 text-sm ${statusInfo.textColor}`}>
              {statusInfo.message}
            </p>
            {userStatus?.rejectedAt && (
              <p className="mt-2 text-xs text-gray-500">
                Rejected {formatDistanceToNow(new Date(userStatus.rejectedAt), { addSuffix: true })}
                {userStatus.rejectedBy && ` by ${userStatus.rejectedBy}`}
              </p>
            )}
            {userStatus?.approvedAt && (
              <p className="mt-2 text-xs text-gray-500">
                Approved {formatDistanceToNow(new Date(userStatus.approvedAt), { addSuffix: true })}
                {userStatus.approvedBy && ` by ${userStatus.approvedBy}`}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Account Information */}
      <div className="rounded-lg bg-white shadow">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium leading-6 text-gray-900">Account Information</h3>
          <div className="mt-5">
            <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <UserIcon className="h-4 w-4 mr-2" />
                  Full Name
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {userStatus?.firstName && userStatus?.lastName
                    ? `${userStatus.firstName} ${userStatus.lastName}`
                    : 'Not provided'
                  }
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <UserIcon className="h-4 w-4 mr-2" />
                  Username
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {userStatus?.username || user?.username}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <EnvelopeIcon className="h-4 w-4 mr-2" />
                  Email Address
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {userStatus?.email || user?.email}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500 flex items-center">
                  <CalendarDaysIcon className="h-4 w-4 mr-2" />
                  Member Since
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {userStatus?.createdAt
                    ? formatDistanceToNow(new Date(userStatus.createdAt), { addSuffix: true })
                    : 'Unknown'
                  }
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      {userStatus?.status === 'PENDING' && (
        <div className="rounded-lg bg-white shadow">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium leading-6 text-gray-900">What happens next?</h3>
            <div className="mt-5">
              <div className="rounded-md bg-blue-50 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <InformationCircleIcon className="h-5 w-5 text-blue-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-blue-700">
                      Our administrators are currently reviewing your registration. This process typically takes 1-2 business days.
                      You'll receive an email notification once your registration has been reviewed.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="mt-4">
                <Link
                  to="/status"
                  className="inline-flex items-center rounded-md bg-primary-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  View Detailed Status
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejected - Action Items */}
      {userStatus?.status === 'REJECTED' && (
        <div className="rounded-lg bg-white shadow">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium leading-6 text-gray-900">Need Help?</h3>
            <div className="mt-5">
              <p className="text-sm text-gray-600">
                If you believe your registration was rejected in error or need clarification on the rejection reason, 
                please contact our support team.
              </p>
              <div className="mt-4 flex space-x-3">
                <button
                  type="button"
                  className="inline-flex items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
                >
                  Contact Support
                </button>
                <Link
                  to="/register"
                  className="inline-flex items-center rounded-md bg-primary-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  Register Again
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;