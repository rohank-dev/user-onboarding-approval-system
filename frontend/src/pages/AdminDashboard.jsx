import React from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import {
  UsersIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  TrendingUpIcon,
  CalendarDaysIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { adminService } from '../services/api';
import { formatDistanceToNow } from 'date-fns';

const AdminDashboard = () => {
  const { data: stats, isLoading, error } = useQuery(
    'adminStats',
    adminService.getStats,
    {
      refetchInterval: 30000, // Refresh every 30 seconds
      retry: 1
    }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircleIcon className="h-12 w-12 text-red-500 mx-auto" />
          <h3 className="mt-2 text-lg font-medium text-gray-900">Failed to load dashboard</h3>
          <p className="mt-1 text-sm text-gray-500">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      name: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: UsersIcon,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      name: 'Pending Approval',
      value: stats?.pendingUsers || 0,
      icon: ClockIcon,
      color: 'bg-yellow-500',
      textColor: 'text-yellow-600',
      bgColor: 'bg-yellow-50'
    },
    {
      name: 'Approved Users',
      value: stats?.approvedUsers || 0,
      icon: CheckCircleIcon,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      name: 'Rejected Users',
      value: stats?.rejectedUsers || 0,
      icon: XCircleIcon,
      color: 'bg-red-500',
      textColor: 'text-red-600',
      bgColor: 'bg-red-50'
    }
  ];

  const activityCards = [
    {
      name: 'New This Week',
      value: stats?.newUsersThisWeek || 0,
      icon: TrendingUpIcon,
      color: 'bg-purple-500',
      textColor: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    {
      name: 'New This Month',
      value: stats?.newUsersThisMonth || 0,
      icon: CalendarDaysIcon,
      color: 'bg-indigo-500',
      textColor: 'text-indigo-600',
      bgColor: 'bg-indigo-50'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
          Admin Dashboard
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Overview of user registrations and approval activities
        </p>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.name}
              className="relative overflow-hidden rounded-lg bg-white px-4 pb-12 pt-5 shadow sm:px-6 sm:pt-6"
            >
              <dt>
                <div className={`absolute rounded-md p-3 ${stat.color}`}>
                  <Icon className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <p className="ml-16 truncate text-sm font-medium text-gray-500">
                  {stat.name}
                </p>
              </dt>
              <dd className="ml-16 flex items-baseline pb-6 sm:pb-7">
                <p className={`text-2xl font-semibold ${stat.textColor}`}>
                  {stat.value.toLocaleString()}
                </p>
              </dd>
            </div>
          );
        })}
      </div>

      {/* Activity Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {activityCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.name}
              className="relative overflow-hidden rounded-lg bg-white px-4 pb-12 pt-5 shadow sm:px-6 sm:pt-6"
            >
              <dt>
                <div className={`absolute rounded-md p-3 ${stat.color}`}>
                  <Icon className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <p className="ml-16 truncate text-sm font-medium text-gray-500">
                  {stat.name}
                </p>
              </dt>
              <dd className="ml-16 flex items-baseline pb-6 sm:pb-7">
                <p className={`text-2xl font-semibold ${stat.textColor}`}>
                  {stat.value.toLocaleString()}
                </p>
              </dd>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="rounded-lg bg-white shadow">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium leading-6 text-gray-900">Quick Actions</h3>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats?.pendingUsers > 0 && (
              <Link
                to="/admin/pending-users"
                className="relative block w-full rounded-lg border-2 border-dashed border-gray-300 p-6 text-center hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                <ClockIcon className="mx-auto h-8 w-8 text-gray-400" />
                <span className="mt-2 block text-sm font-medium text-gray-900">
                  Review Pending Users
                </span>
                <span className="mt-1 block text-sm text-gray-500">
                  {stats.pendingUsers} users waiting for approval
                </span>
              </Link>
            )}
            
            <div className="relative block w-full rounded-lg border-2 border-dashed border-gray-300 p-6 text-center">
              <ChartBarIcon className="mx-auto h-8 w-8 text-gray-400" />
              <span className="mt-2 block text-sm font-medium text-gray-900">
                View Reports
              </span>
              <span className="mt-1 block text-sm text-gray-500">
                Coming soon
              </span>
            </div>

            <div className="relative block w-full rounded-lg border-2 border-dashed border-gray-300 p-6 text-center">
              <UsersIcon className="mx-auto h-8 w-8 text-gray-400" />
              <span className="mt-2 block text-sm font-medium text-gray-900">
                User Management
              </span>
              <span className="mt-1 block text-sm text-gray-500">
                Coming soon
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div className="rounded-lg bg-white shadow">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium leading-6 text-gray-900">Recent Activity</h3>
            <div className="mt-5">
              <div className="flow-root">
                <ul role="list" className="-mb-8">
                  {stats.recentActivity.map((activity, index) => (
                    <li key={activity.id}>
                      <div className="relative pb-8">
                        {index !== stats.recentActivity.length - 1 && (
                          <span
                            className="absolute left-5 top-5 -ml-px h-full w-0.5 bg-gray-200"
                            aria-hidden="true"
                          />
                        )}
                        <div className="relative flex items-start space-x-3">
                          <div className="relative">
                            <div className={`flex h-10 w-10 items-center justify-center rounded-full ring-8 ring-white ${
                              activity.status === 'APPROVED' ? 'bg-green-500' :
                              activity.status === 'REJECTED' ? 'bg-red-500' :
                              'bg-yellow-500'
                            }`}>
                              {activity.status === 'APPROVED' ? (
                                <CheckCircleIcon className="h-5 w-5 text-white" />
                              ) : activity.status === 'REJECTED' ? (
                                <XCircleIcon className="h-5 w-5 text-white" />
                              ) : (
                                <ClockIcon className="h-5 w-5 text-white" />
                              )}
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div>
                              <div className="text-sm">
                                <span className="font-medium text-gray-900">
                                  {activity.firstName} {activity.lastName}
                                </span>
                              </div>
                              <p className="mt-0.5 text-sm text-gray-500">
                                {activity.email} • {activity.username}
                              </p>
                              <p className="mt-0.5 text-xs text-gray-400">
                                {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;