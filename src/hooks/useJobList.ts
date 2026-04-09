import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { showErrorToast } from '@/lib/toast-utils';
import type { JobListItem } from '@/types/api';

interface UniqueUser {
  user_id: string;
  display: string; // email or name from metadata, fallback to user_id
}

interface UseJobListReturn {
  jobs: JobListItem[];
  filteredJobs: JobListItem[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterType: string;
  setFilterType: (type: string) => void;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  dateFrom: string;
  setDateFrom: (date: string) => void;
  dateTo: string;
  setDateTo: (date: string) => void;
  filterUserId: string | undefined;
  setFilterUserId: (userId: string | undefined) => void;
  contentTypes: string[];
  uniqueUsers: UniqueUser[];
  isPolling: boolean;
  refetch: () => Promise<void>;
}

export function useJobList(): UseJobListReturn {
  const [jobs, setJobs] = useState<JobListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [filterUserId, setFilterUserId] = useState<string | undefined>(undefined);

  // Track previous job statuses to detect processing → failed transitions
  const prevJobsRef = useRef<Map<string, string>>(new Map());

  const fetchJobs = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
        prevJobsRef.current.clear(); // Reset on full refresh so filter-change toasts don't fire
      }
      setError(null);
      // Use the results jobs API endpoint with date and user filtering
      const response = await api.listResultsJobs(
        50,
        dateFrom || undefined,
        dateTo || undefined,
        filterUserId,
      );
      const data = response.data;

      // The results endpoint returns JobListItem format directly
      const jobsList: JobListItem[] = (data.jobs || []);

      setJobs(jobsList);

      // Detect processing → failed transitions and fire a toast
      jobsList.forEach((job) => {
        const prevStatus = prevJobsRef.current.get(job.job_id);
        if (prevStatus === 'processing' && job.status === 'failed') {
          showErrorToast(
            'Job Failed',
            job.error_message || `Job ${job.job_id.substring(0, 8)} failed`,
          );
        }
        prevJobsRef.current.set(job.job_id, job.status || '');
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, filterUserId]);

  // Filter jobs based on search and filters
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          job.job_id.toLowerCase().includes(query) ||
          job.content_type?.toLowerCase().includes(query) ||
          job.content_id?.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      // Type filter
      if (filterType !== 'all' && job.content_type !== filterType) {
        return false;
      }

      // Status filter
      if (filterStatus !== 'all' && job.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [jobs, searchQuery, filterType, filterStatus]);

  // Get unique content types for filter
  const contentTypes = useMemo(() => {
    return Array.from(new Set(jobs.map(j => j.content_type).filter(Boolean))) as string[];
  }, [jobs]);

  // Extract unique users from all jobs (only meaningful for admins who see all jobs)
  const uniqueUsers = useMemo((): UniqueUser[] => {
    const seen = new Map<string, UniqueUser>();
    for (const job of jobs) {
      if (!job.user_id || seen.has(job.user_id)) continue;
      const display =
        job.metadata?.triggered_by_username ||
        job.triggered_by?.username ||
        job.metadata?.triggered_by_email ||
        job.triggered_by?.email ||
        job.user_id;
      seen.set(job.user_id, { user_id: job.user_id, display });
    }
    return Array.from(seen.values()).sort((a, b) => a.display.localeCompare(b.display));
  }, [jobs]);

  // Refetch when date or user filters change
  useEffect(() => {
    fetchJobs();
  }, [dateFrom, dateTo, filterUserId, fetchJobs]);

  // Poll every 10s while any job is processing
  useEffect(() => {
    const hasProcessing = jobs.some((j) => j.status === 'processing');
    if (!hasProcessing) return;
    const id = setInterval(() => fetchJobs(true), 10000);
    return () => clearInterval(id);
  }, [jobs, fetchJobs]);

  return {
    jobs,
    filteredJobs,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    filterStatus,
    setFilterStatus,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    filterUserId,
    setFilterUserId,
    contentTypes,
    uniqueUsers,
    isPolling: jobs.some((j) => j.status === 'processing'),
    refetch: () => fetchJobs(true),
  };
}
