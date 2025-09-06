import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { api } from '../utils/api';
import { FileText, Download, Eye, Calendar, HardDrive } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const Receipts = () => {
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const { data: receiptsData, isLoading, refetch } = useQuery(
    'receipts',
    () => api.get('/receipts/list').then(res => res.data),
    {
      refetchOnWindowFocus: false,
      staleTime: 30000,
    }
  );

  const receipts = receiptsData?.receipts || [];

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleViewReceipt = (filename) => {
    // Open receipt in new tab
    window.open(`/api/receipts/view/${filename}`, '_blank');
  };

  const handleDownloadReceipt = (filename) => {
    // Download receipt file
    const link = document.createElement('a');
    link.href = `/api/receipts/download/${filename}`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Saved Receipts</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage your saved receipt files
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => refetch()}
            className="btn btn-outline"
            disabled={isLoading}
          >
            <HardDrive className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Receipts List */}
      <div className="card">
        <div className="card-content">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" />
            </div>
          ) : receipts.length > 0 ? (
            <div className="space-y-4">
              {receipts.map((receipt, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <FileText className="h-8 w-8 text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {receipt.filename}
                      </h3>
                      <p className="text-sm text-gray-500">
                        Created: {formatDate(receipt.createdAt)} • Size: {formatFileSize(receipt.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleViewReceipt(receipt.filename)}
                      className="btn btn-outline btn-sm"
                      title="View Receipt"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDownloadReceipt(receipt.filename)}
                      className="btn btn-primary btn-sm"
                      title="Download Receipt"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No receipts found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Receipts will appear here when you save them from orders.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Receipt Statistics */}
      {receipts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card">
            <div className="card-content">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Receipts</p>
                  <p className="text-2xl font-bold text-gray-900">{receipts.length}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-content">
              <div className="flex items-center">
                <HardDrive className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Size</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatFileSize(receipts.reduce((sum, receipt) => sum + receipt.size, 0))}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-content">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-purple-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Latest Receipt</p>
                  <p className="text-sm font-bold text-gray-900">
                    {receipts.length > 0 ? formatDate(receipts[0].createdAt) : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Receipts;
