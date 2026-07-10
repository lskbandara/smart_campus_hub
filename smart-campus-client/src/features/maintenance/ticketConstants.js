export const TICKET_STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];
export const TICKET_PRIORITIES = ['High', 'Medium', 'Low'];
export const TICKET_CATEGORIES = ['Electrical', 'Furniture', 'IT Equipment', 'HVAC', 'Plumbing', 'Others'];

export const normalizeStatus = (status) => (status || '').toLowerCase().trim();
export const normalizePriority = (priority) => (priority || '').toLowerCase().trim();

export const getTechnicianLabel = (technicians, assigneeId) => {
  if (!assigneeId) return 'Unassigned';
  const match = technicians.find((tech) => tech.id === assigneeId);
  return match ? `${match.name} (${match.email})` : assigneeId;
};
