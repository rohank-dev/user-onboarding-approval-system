import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import toast from 'react-hot-toast';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  EyeIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { adminService, handleApiError } from '../services/api';
import { formatDistanceToNow } from 'date-fns';

const PendingUsersTable = () => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 10;

  const queryClient = useQueryClient();

  // Fetch pending users
  const { 
    data: usersData, 
    isLoading, 
    error, 
    refetch 
  } = useQuery(
    ['pendingUsers', page],
    () => adminService.getPendingUsers(page, limit),
    {
      keepPreviousData: true,
      onError: (error) => {
        const errorInfo = handleApiError(error);
        toast.error(errorInfo.message);
      }
    }
  );

  // Approve user mutation
  const approveUserMutation = useMutation(
    ({ userId, reason }) => adminService.approveUser(userId, reason),
    {
      onSuccess: (data) => {
        toast.success(`User ${data.user.username} approved successfully`);
        queryClient.invalidateQueries('pendingUsers');
        queryClient.invalidateQueries('adminStats');
      },
      onError: (error) => {
        const errorInfo = handleApiError(error);
        toast.error(errorInfo.message);
      }
    }
  );

  // Reject user mutation
  const rejectUserMutation = useMutation(
    ({ userId, reason }) => adminService.rejectUser(userId, reason),
    {
      onSuccess: (data) => {
        toast.success(`User ${data.user.username} rejected`);
        queryClient.invalidateQueries('pendingUsers');
        queryClient.invalidateQueries('adminStats');
        setShowRejectModal(false);
        setSelectedUser(null);
        setRejectionReason('');
      },
      onError: (error) => {
        const errorInfo = handleApiError(error);
        toast.error(errorInfo.message);
      }
    }
  );

  const handleApprove = (user) => {
    if (window.confirm(`Are you sure you want to approve ${user.username}?`)) {
      approveUserMutation.mutate({ userId: user.id, reason: '' });
    }
  };

  const handleReject = (user) => {
    setSelectedUser(user);
    setShowRejectModal(true);
  };

  const handleRejectSubmit = () => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }
    rejectUserMutation.mutate({ 
      userId: selectedUser.id, 
      reason: rejectionReason 
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Error loading users</h3>
        <p className="mt-1 text-sm text-gray-500">Unable to fetch pending users</p>
        <button
          onClick={() => refetch()}
          className="mt-4 inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
        >
          Try again
        </button>
      </div>
    );
  }

  const users = usersData?.users || [];
  const pagination = usersData?.pagination || {};

  if (users.length === 0) {
    return (
      <div className="text-center py-8">
        <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No pending users</h3>
        <p className="mt-1 text-sm text-gray-500">All users have been processed</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {users.map((user) => (
            <li key={user.id}>
              <div className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-gray-600">
                          {user.firstName[0]}{user.lastName[0]}
                        </span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <div className="flex items-center">
                        <p className="text-sm font-medium text-gray-900">
                          {user.firstName} {user.lastName}
                        </p>
                        <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          <ClockIcon className="h-3 w-3 mr-1" />
                          Pending
                        </span>
                      </div>
                      <div className="mt-1">
                        <p className="text-sm text-gray-600">
                          @{user.username} • {user.email}
                        </p>
                        <p className="text-xs text-gray-500">
                          Registered {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })} 
                          {user.daysPending && (
                            <span className="ml-2">
                              ({user.daysPending} days pending)
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleApprove(user)}
                      disabled={approveUserMutation.isLoading}
                      className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                    >
                      <CheckCircleIcon className="h-4 w-4 mr-1" />
                      Approve
                    </button>
                    
                    <button
                      onClick={() => handleReject(user)}
                      disabled={rejectUserMutation.isLoading}
                      className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                    >
                      <XCircleIcon className="h-4 w-4 mr-1" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Page {pagination.currentPage} of {pagination.totalPages} 
            ({pagination.totalUsers} total users)
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={!pagination.hasPrevPage}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(page + 1)}
              disabled={!pagination.hasNextPage}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900">
                Reject User: {selectedUser?.username}
              </h3>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">
                  Reason for rejection *
                </label>
                <textarea
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  rows="3"
                  placeholder="Please provide a clear reason for rejection..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setSelectedUser(null);
                    setRejectionReason('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRejectSubmit}
                  disabled={rejectUserMutation.isLoading || !rejectionReason.trim()}
                  className="px-4 py-2 bg-red-600 border border-transparent rounded-md text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {rejectUserMutation.isLoading ? 'Rejecting...' : 'Reject User'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PendingUsersTable;