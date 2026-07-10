import React, { useContext, useEffect, useState } from 'react';
import { TicketContext } from '../../features/maintenance/TicketContext';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import {
  TICKET_STATUSES,
  TICKET_PRIORITIES,
  TICKET_CATEGORIES,
  normalizeStatus,
  normalizePriority,
  getTechnicianLabel,
} from '../../features/maintenance/ticketConstants';
import { FiFilter, FiX, FiEye, FiUser, FiClock, FiAlertCircle, FiCheckCircle, FiPlay, FiLoader, FiSearch, FiTool, FiCalendar, FiTag, FiTrendingUp } from 'react-icons/fi';

const AllTicketsPage = () => {
  const { state, fetchAllTickets, assignTicket, updateStatus, rejectTicket } = useContext(TicketContext);
  const { allTickets, loading, error } = state;
  const [technicians, setTechnicians] = useState([]);

  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    category: '',
    assignee: ''
  });

  const [debouncedFilters, setDebouncedFilters] = useState(filters);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 500);
    return () => clearTimeout(handler);
  }, [filters]);

  useEffect(() => {
    fetchAllTickets();
  }, [fetchAllTickets]);

  useEffect(() => {
    const loadTechnicians = async () => {
      try {
        const response = await authApi.listTechnicians();
        setTechnicians(response.data);
      } catch (err) {
        console.error('Failed to load technicians', err);
      }
    };
    loadTechnicians();
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleClearFilters = () => {
    setFilters({ status: '', priority: '', category: '', assignee: '' });
  };

  const getStatusColor = (status) => {
    const normalized = normalizeStatus(status);
    if (normalized === 'open') return 'bg-blue-100 text-blue-700';
    if (normalized === 'in progress') return 'bg-yellow-100 text-yellow-700';
    if (normalized === 'resolved') return 'bg-green-100 text-green-700';
    if (normalized === 'rejected') return 'bg-red-100 text-red-700';
    if (normalized === 'assigned') return 'bg-purple-100 text-purple-700';
    return 'bg-gray-100 text-gray-700';
  };

  const getPriorityColor = (priority) => {
    const normalized = normalizePriority(priority);
    if (normalized === 'high') return 'bg-red-100 text-red-700 border-red-300';
    if (normalized === 'medium') return 'bg-orange-100 text-orange-700 border-orange-300';
    if (normalized === 'low') return 'bg-green-100 text-green-700 border-green-300';
    return 'bg-gray-100 text-gray-700 border-gray-300';
  };

  const getStatusBadgeStyle = (status) => {
    const normalized = normalizeStatus(status);
    if (normalized === 'open') return { backgroundColor: '#3b82f6', color: '#ffffff' };
    if (normalized === 'in progress') return { backgroundColor: '#f59e0b', color: '#ffffff' };
    if (normalized === 'resolved') return { backgroundColor: '#10b981', color: '#ffffff' };
    if (normalized === 'rejected') return { backgroundColor: '#ef4444', color: '#ffffff' };
    if (normalized === 'assigned') return { backgroundColor: '#8b5cf6', color: '#ffffff' };
    return { backgroundColor: '#6b7280', color: '#ffffff' };
  };

  const getPriorityBadgeStyle = (priority) => {
    const normalized = normalizePriority(priority);
    if (normalized === 'high') return { backgroundColor: '#fef2f2', color: '#dc2626', borderColor: '#fecaca' };
    if (normalized === 'medium') return { backgroundColor: '#fff7ed', color: '#ea580c', borderColor: '#fed7aa' };
    if (normalized === 'low') return { backgroundColor: '#f0fdf4', color: '#16a34a', borderColor: '#bbf7d0' };
    return { backgroundColor: '#f9fafb', color: '#6b7280', borderColor: '#d1d5db' };
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const handleAssignTicket = async (ticketId) => {
    if (technicians.length === 0) {
      alert('No technicians available. Assign the TECHNICIAN role to a user first.');
      return;
    }

    const optionsText = technicians
      .map((tech, index) => `${index + 1}. ${tech.name} (${tech.email})`)
      .join('\n');
    const choice = prompt(`Enter technician number to assign:\n\n${optionsText}`);
    if (!choice) return;

    const selectedIndex = Number.parseInt(choice, 10) - 1;
    if (Number.isNaN(selectedIndex) || selectedIndex < 0 || selectedIndex >= technicians.length) {
      alert('Invalid technician selection.');
      return;
    }

    try {
      await assignTicket(ticketId, technicians[selectedIndex].id);
      alert('Ticket assigned successfully');
    } catch (err) {
      alert(`Error: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleUpdateStatus = async (ticketId, newStatus) => {
    try {
      await updateStatus(ticketId, newStatus);
      alert('Status updated successfully');
    } catch (err) {
      alert(`Error: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleRejectTicket = async (ticketId) => {
    const reason = prompt('Enter rejection reason:');
    if (reason && reason.trim()) {
      try {
        await rejectTicket(ticketId, reason.trim());
        alert('Ticket rejected successfully');
      } catch (err) {
        alert(`Error: ${err.response?.data?.error || err.message}`);
      }
    }
  };

  const filteredTickets = allTickets.filter(ticket => {
    if (debouncedFilters.status && normalizeStatus(ticket.status) !== normalizeStatus(debouncedFilters.status)) return false;
    if (debouncedFilters.priority && normalizePriority(ticket.priority) !== normalizePriority(debouncedFilters.priority)) return false;
    if (debouncedFilters.category && ticket.category !== debouncedFilters.category) return false;
    if (debouncedFilters.assignee && ticket.assignee !== debouncedFilters.assignee) return false;
    return true;
  });

  const isOpenStatus = (status) => normalizeStatus(status) === 'open';

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      padding: '32px 16px'
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto'
      }}>
        <div style={{
          marginBottom: '32px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <FiTool size={36} style={{ color: '#1f2937' }} />
          <h1 style={{
            fontSize: '32px',
            fontWeight: '700',
            color: '#1f2937',
            margin: 0
          }}>All Tickets Management</h1>
        </div>

        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          padding: '24px',
          marginBottom: '32px',
          border: '1px solid #e2e8f0'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px'
          }}>
            <FiFilter size={20} style={{ color: '#1f2937' }} />
            <h2 style={{
              fontSize: '20px',
              fontWeight: '600',
              color: '#1f2937',
              margin: 0
            }}>Filters</h2>
          </div>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginBottom: '20px'
          }}>
            <div>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '6px'
              }}>Status</label>
              <select
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s ease',
                  backgroundColor: '#ffffff'
                }}
                onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              >
                <option value="">All Status</option>
                {TICKET_STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '6px'
              }}>Priority</label>
              <select
                name="priority"
                value={filters.priority}
                onChange={handleFilterChange}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s ease',
                  backgroundColor: '#ffffff'
                }}
                onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              >
                <option value="">All Priority</option>
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '6px'
              }}>Category</label>
              <select
                name="category"
                value={filters.category}
                onChange={handleFilterChange}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s ease',
                  backgroundColor: '#ffffff'
                }}
                onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              >
                <option value="">All Categories</option>
                {TICKET_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '6px'
              }}>Assignee</label>
              <input
                type="text"
                name="assignee"
                value={filters.assignee}
                onChange={handleFilterChange}
                placeholder="Technician name"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s ease',
                  backgroundColor: '#ffffff'
                }}
                onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              />
            </div>
          </div>

          <button
            onClick={handleClearFilters}
            style={{
              padding: '10px 20px',
              backgroundColor: '#d1d5db',
              color: '#374151',
              fontWeight: '500',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#9ca3af'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#d1d5db'}
          >
            <FiX size={16} />
            Clear Filters
          </button>
        </div>

        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}>
          <div style={{
            overflowX: 'auto'
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse'
            }}>
              <thead>
                <tr style={{
                  backgroundColor: '#f9fafb',
                  borderBottom: '1px solid #e5e7eb'
                }}>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FiSearch size={14} />
                      TICKET ID
                    </div>
                  </th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>TITLE</th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FiTag size={14} />
                      CATEGORY
                    </div>
                  </th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FiTrendingUp size={14} />
                      PRIORITY
                    </div>
                  </th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FiUser size={14} />
                      REPORTER
                    </div>
                  </th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FiUser size={14} />
                      ASSIGNEE
                    </div>
                  </th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>STATUS</th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FiCalendar size={14} />
                      CREATED
                    </div>
                  </th>
                  <th style={{
                    padding: '16px 20px',
                    textAlign: 'center',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan="9" style={{
                      textAlign: 'center',
                      padding: '32px',
                      color: '#6b7280',
                      fontSize: '16px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                        <FiLoader size={20} style={{ animation: 'spin 1s linear infinite' }} />
                        Loading...
                      </div>
                    </td>
                  </tr>
                )}
                {error && (
                  <tr>
                    <td colSpan="9" style={{
                      textAlign: 'center',
                      padding: '32px',
                      color: '#ef4444',
                      fontSize: '16px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                        <FiAlertCircle size={20} />
                        Error: {error}
                      </div>
                    </td>
                  </tr>
                )}
                {!loading && !error && filteredTickets.length === 0 && (
                  <tr>
                    <td colSpan="9" style={{
                      textAlign: 'center',
                      padding: '32px',
                      color: '#6b7280',
                      fontSize: '16px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                        <FiSearch size={20} />
                        No tickets found
                      </div>
                    </td>
                  </tr>
                )}
                {!loading && !error && filteredTickets.map((ticket) => (
                  <tr key={ticket.id} style={{
                    borderBottom: '1px solid #f3f4f6',
                    transition: 'background-color 0.2s ease'
                  }}>
                    <td style={{
                      padding: '16px 20px',
                      fontWeight: '500',
                      color: '#1f2937',
                      fontSize: '14px',
                      fontFamily: 'monospace',
                      backgroundColor: '#f8fafc',
                      borderRadius: '4px',
                      margin: '4px 0'
                    }}>{ticket.id || 'N/A'}</td>
                    <td style={{
                      padding: '16px 20px',
                      color: '#374151',
                      fontSize: '14px',
                      maxWidth: '200px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }} title={ticket.description}>
                      {ticket.resourceLocation || ticket.description?.slice(0, 40) || 'N/A'}
                    </td>
                    <td style={{
                      padding: '16px 20px',
                      color: '#374151',
                      fontSize: '14px'
                    }}>{ticket.category || 'N/A'}</td>
                    <td style={{
                      padding: '16px 20px'
                    }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '16px',
                        fontSize: '12px',
                        fontWeight: '500',
                        border: '1px solid',
                        ...getPriorityBadgeStyle(ticket.priority)
                      }}>
                        {normalizePriority(ticket.priority) === 'high' && <FiAlertCircle size={12} />}
                        {normalizePriority(ticket.priority) === 'medium' && <FiAlertCircle size={12} />}
                        {normalizePriority(ticket.priority) === 'low' && <FiCheckCircle size={12} />}
                        {ticket.priority || 'N/A'}
                      </span>
                    </td>
                    <td style={{
                      padding: '16px 20px',
                      color: '#374151',
                      fontSize: '14px'
                    }}>{ticket.userId || 'N/A'}</td>
                    <td style={{
                      padding: '16px 20px',
                      color: '#374151',
                      fontSize: '14px'
                    }}>{getTechnicianLabel(technicians, ticket.assignee)}</td>
                    <td style={{
                      padding: '16px 20px'
                    }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '16px',
                        fontSize: '12px',
                        fontWeight: '500',
                        ...getStatusBadgeStyle(ticket.status)
                      }}>
                        {normalizeStatus(ticket.status) === 'open' && <FiClock size={12} />}
                        {normalizeStatus(ticket.status) === 'in progress' && <FiPlay size={12} />}
                        {normalizeStatus(ticket.status) === 'resolved' && <FiCheckCircle size={12} />}
                        {normalizeStatus(ticket.status) === 'rejected' && <FiX size={12} />}
                        {normalizeStatus(ticket.status) === 'assigned' && <FiAlertCircle size={12} />}
                        {ticket.status}
                      </span>
                    </td>
                    <td style={{
                      padding: '16px 20px',
                      color: '#374151',
                      fontSize: '14px'
                    }}>{formatDate(ticket.createdDate)}</td>
                    <td style={{
                      padding: '16px 20px',
                      textAlign: 'center'
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        justifyContent: 'center',
                        flexWrap: 'wrap'
                      }}>
                        <Link
                          to={`/admin/maintenance/ticket/${ticket.id}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            backgroundColor: '#3b82f6',
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: '500',
                            borderRadius: '6px',
                            textDecoration: 'none',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.backgroundColor = '#2563eb';
                            e.target.style.transform = 'translateY(-1px)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.backgroundColor = '#3b82f6';
                            e.target.style.transform = 'translateY(0)';
                          }}
                        >
                          <FiEye size={12} />
                          View
                        </Link>
                        
                        {isOpenStatus(ticket.status) && !ticket.assignee && (
                          <button
                            onClick={() => handleAssignTicket(ticket.id)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              backgroundColor: '#8b5cf6',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: '500',
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.backgroundColor = '#7c3aed';
                              e.target.style.transform = 'translateY(-1px)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.backgroundColor = '#8b5cf6';
                              e.target.style.transform = 'translateY(0)';
                            }}
                          >
                            <FiUser size={12} />
                            Assign
                          </button>
                        )}
                        
                        {isOpenStatus(ticket.status) && (
                          <button
                            onClick={() => handleRejectTicket(ticket.id)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              backgroundColor: '#ef4444',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: '500',
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.backgroundColor = '#dc2626';
                              e.target.style.transform = 'translateY(-1px)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.backgroundColor = '#ef4444';
                              e.target.style.transform = 'translateY(0)';
                            }}
                          >
                            <FiX size={12} />
                            Reject
                          </button>
                        )}
                        
                        {ticket.status === 'OPEN' && ticket.assignee && (
                          <button
                            onClick={() => handleUpdateStatus(ticket.id, 'IN_PROGRESS')}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              backgroundColor: '#f59e0b',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: '500',
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.backgroundColor = '#d97706';
                              e.target.style.transform = 'translateY(-1px)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.backgroundColor = '#f59e0b';
                              e.target.style.transform = 'translateY(0)';
                            }}
                          >
                            <FiPlay size={12} />
                            Start
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AllTicketsPage;
