package com.smartcampus.smart_campus_api.service.ticket;

import com.smartcampus.smart_campus_api.dto.request.TicketCommentCreateDto;
import com.smartcampus.smart_campus_api.dto.request.TicketCreateDto;
import com.smartcampus.smart_campus_api.model.auth.Role;
import com.smartcampus.smart_campus_api.model.auth.User;
import com.smartcampus.smart_campus_api.model.ticket.Ticket;
import com.smartcampus.smart_campus_api.model.ticket.TicketComment;
import com.smartcampus.smart_campus_api.model.ticket.TicketStatus;
import com.smartcampus.smart_campus_api.repository.auth.UserRepository;
import com.smartcampus.smart_campus_api.repository.ticket.TicketRepository;
import com.smartcampus.smart_campus_api.service.notification.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class TicketService {

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationService notificationService;

    public Ticket createTicket(TicketCreateDto dto, String userId) {
        Ticket ticket = new Ticket();
        ticket.setResourceLocation(dto.getResourceLocation());
        ticket.setCategory(dto.getCategory());
        ticket.setDescription(dto.getDescription());
        ticket.setPriority(dto.getPriority());
        ticket.setContactDetails(dto.getContactDetails());
        ticket.setStatus(TicketStatus.OPEN.getLabel());
        ticket.setCreatedDate(LocalDateTime.now());
        ticket.setUserId(userId);
        ticket.setImages(dto.getImages() != null ? new ArrayList<>(dto.getImages()) : new ArrayList<>());
        ticket.setComments(new ArrayList<>());
        ticket.setWorkProgress(0);
        return ticketRepository.save(ticket);
    }

    public List<Ticket> getUserTickets(String userId) {
        return ticketRepository.findByUserIdOrderByCreatedDateDesc(userId);
    }

    public Ticket getTicketById(String id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found"));
    }

    public Ticket getTicketForUser(String id, String userId, boolean isAdmin, boolean isTechnician) {
        Ticket ticket = getTicketById(id);
        if (isAdmin) {
            return ticket;
        }
        if (Objects.equals(ticket.getUserId(), userId)) {
            return ticket;
        }
        if (isTechnician && Objects.equals(ticket.getAssignee(), userId)) {
            return ticket;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this ticket");
    }

    public List<Ticket> getAllTickets() {
        return ticketRepository.findAll();
    }

    public Ticket assignTicket(String id, String assignee) {
        Ticket ticket = getTicketById(id);
        String resolvedAssigneeId = resolveAssigneeId(assignee);

        if (resolvedAssigneeId == null) {
            ticket.setAssignee(null);
            ticket.setStatus(TicketStatus.OPEN.getLabel());
            ticket.setWorkProgress(0);
        } else {
            User technician = userRepository.findById(resolvedAssigneeId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Technician not found"));
            if (!technician.getRoles().contains(Role.TECHNICIAN) && !technician.getRoles().contains(Role.ADMIN)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected user is not a technician");
            }
            ticket.setAssignee(resolvedAssigneeId);
            if (!TicketStatus.RESOLVED.getLabel().equalsIgnoreCase(ticket.getStatus())) {
                ticket.setStatus(TicketStatus.ASSIGNED.getLabel());
            }
            if (ticket.getWorkProgress() == null) {
                ticket.setWorkProgress(0);
            }
        }

        return ticketRepository.save(ticket);
    }

    public Ticket updateStatus(String id, String status) {
        Ticket ticket = getTicketById(id);
        String oldStatus = ticket.getStatus();
        ticket.setStatus(status);

        if (TicketStatus.RESOLVED.getLabel().equalsIgnoreCase(status)) {
            ticket.setWorkProgress(100);
        } else if (TicketStatus.OPEN.getLabel().equalsIgnoreCase(status)) {
            ticket.setWorkProgress(0);
            ticket.setAssignee(null);
        } else if ((TicketStatus.ASSIGNED.getLabel().equalsIgnoreCase(status)
                || TicketStatus.IN_PROGRESS.getLabel().equalsIgnoreCase(status))
                && ticket.getWorkProgress() == null) {
            ticket.setWorkProgress(0);
        }

        Ticket savedTicket = ticketRepository.save(ticket);

        if (!Objects.equals(oldStatus, status) && ticket.getUserId() != null) {
            notificationService.notifyTicketStatusChanged(ticket.getUserId(), ticket.getId(), status);
        }

        return savedTicket;
    }

    public Ticket rejectTicket(String id, String reason) {
        Ticket ticket = getTicketById(id);
        ticket.setStatus(TicketStatus.REJECTED.getLabel());
        ticket.setRejectionReason(reason);
        Ticket savedTicket = ticketRepository.save(ticket);

        if (ticket.getUserId() != null) {
            notificationService.notifyTicketStatusChanged(
                    ticket.getUserId(), ticket.getId(), TicketStatus.REJECTED.getLabel());
        }

        return savedTicket;
    }

    public List<Ticket> getAssignedTickets(String assigneeUserId) {
        return ticketRepository.findByAssigneeOrderByCreatedDateDesc(assigneeUserId.trim());
    }

    public Ticket startWork(String id) {
        Ticket ticket = getTicketById(id);
        ticket.setStatus(TicketStatus.IN_PROGRESS.getLabel());
        if (ticket.getWorkProgress() == null) {
            ticket.setWorkProgress(0);
        }
        return ticketRepository.save(ticket);
    }

    public Ticket resolveTicket(String id, String resolutionNotes) {
        Ticket ticket = getTicketById(id);
        ticket.setStatus(TicketStatus.RESOLVED.getLabel());
        ticket.setResolutionNotes(resolutionNotes);
        ticket.setWorkProgress(100);
        Ticket savedTicket = ticketRepository.save(ticket);

        if (ticket.getUserId() != null) {
            notificationService.notifyTicketStatusChanged(
                    ticket.getUserId(), ticket.getId(), TicketStatus.RESOLVED.getLabel());
        }

        return savedTicket;
    }

    public Ticket updateWorkProgress(String id, int progress) {
        Ticket ticket = getTicketById(id);
        int safeProgress = Math.max(0, Math.min(100, progress));
        ticket.setWorkProgress(safeProgress);

        if (safeProgress >= 100) {
            ticket.setWorkProgress(100);
        } else if (TicketStatus.RESOLVED.getLabel().equalsIgnoreCase(ticket.getStatus())) {
            ticket.setStatus(TicketStatus.IN_PROGRESS.getLabel());
        } else if (safeProgress > 0 && !TicketStatus.IN_PROGRESS.getLabel().equalsIgnoreCase(ticket.getStatus())) {
            ticket.setStatus(TicketStatus.IN_PROGRESS.getLabel());
        } else if (safeProgress == 0 && TicketStatus.IN_PROGRESS.getLabel().equalsIgnoreCase(ticket.getStatus())) {
            ticket.setStatus(TicketStatus.ASSIGNED.getLabel());
        }

        return ticketRepository.save(ticket);
    }

    public Ticket addComment(String id, TicketCommentCreateDto dto) {
        if (dto.getContent() == null || dto.getContent().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comment content is required");
        }

        Ticket ticket = getTicketById(id);
        List<TicketComment> comments = ticket.getComments() != null ? ticket.getComments() : new ArrayList<>();
        String authorName = dto.getAuthorName() != null && !dto.getAuthorName().isBlank() ? dto.getAuthorName() : "System";
        comments.add(new TicketComment(
                authorName,
                dto.getAuthorRole() != null && !dto.getAuthorRole().isBlank() ? dto.getAuthorRole() : "Support Team",
                dto.getContent().trim(),
                LocalDateTime.now()
        ));
        ticket.setComments(comments);
        Ticket savedTicket = ticketRepository.save(ticket);

        if (ticket.getUserId() != null && !Objects.equals(ticket.getUserId(), dto.getAuthorId())) {
            notificationService.notifyNewTicketComment(ticket.getUserId(), ticket.getId(), authorName);
        }

        return savedTicket;
    }

    public Ticket updateUserTicket(String id, TicketCreateDto dto, String userId) {
        Ticket ticket = getOwnedTicket(id, userId);
        ticket.setResourceLocation(dto.getResourceLocation());
        ticket.setCategory(dto.getCategory());
        ticket.setDescription(dto.getDescription());
        ticket.setPriority(dto.getPriority());
        ticket.setContactDetails(dto.getContactDetails());
        ticket.setImages(dto.getImages() != null ? new ArrayList<>(dto.getImages()) : new ArrayList<>());
        return ticketRepository.save(ticket);
    }

    public void deleteUserTicket(String id, String userId) {
        Ticket ticket = getOwnedTicket(id, userId);
        ticketRepository.delete(ticket);
    }

    private Ticket getOwnedTicket(String id, String userId) {
        Ticket ticket = getTicketById(id);
        if (!Objects.equals(ticket.getUserId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only modify your own tickets");
        }
        if (!TicketStatus.OPEN.getLabel().equalsIgnoreCase(ticket.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only open tickets can be edited or deleted");
        }
        return ticket;
    }

    private String resolveAssigneeId(String assignee) {
        if (assignee == null || assignee.isBlank()) {
            return null;
        }
        String trimmed = assignee.trim();
        if (userRepository.findById(trimmed).isPresent()) {
            return trimmed;
        }
        return userRepository.findByEmail(trimmed)
                .map(User::getId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Technician not found. Select a valid technician from the list."));
    }
}
