# Feedback Service API Documentation

**Base URL:** `http://localhost/`

---

## Health Check

### GET `/feedback/health/`
Health check endpoint for service monitoring.

**Authentication:** None required

**Response:**
```/dev/null/response.json#L1-4
{
  "status": "healthy",
  "service": "feedback-service"
}
```

---

## Feedback Endpoints

### GET `/feedback/`
List all approved feedbacks with pagination, filtering, and sorting.

**Authentication:** None required (public)

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number for pagination |
| `page_size` | integer | Items per page (max 100, default 10) |
| `subject_type` | string | Filter by category/subject type |
| `author_id` | uuid | Filter by author's user ID |
| `sort` | string | Sorting option: `popular`, `oldest`, or default (newest) |

**Response:** Paginated list of approved feedbacks with `likes_count`, `comments_count`, and `is_liked_by_user` (if authenticated).

---

### POST `/feedback/`
Create a new feedback.

**Authentication:** Required (JWT cookie)

**Content-Type:** `multipart/form-data` or `application/x-www-form-urlencoded`

**Request Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `subject_type` | string | Yes | Category of the feedback |
| `title` | string | Yes | Feedback title |
| `content` | string | Yes | Feedback content |

**Response:** Created feedback object (status: 201)

---

### GET `/feedback/me/`
List feedbacks created by the authenticated user (includes all statuses).

**Authentication:** Required (JWT cookie)

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number |
| `page_size` | integer | Items per page |

**Response:** Paginated list of user's feedbacks.

---

### GET `/feedback/<uuid:id>/`
Retrieve a single feedback by ID.

**Authentication:** None required

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | uuid | Feedback ID |

**Response:** Feedback object with counts and attachments.

---

### PUT/PATCH `/feedback/<uuid:id>/`
Update a feedback.

**Authentication:** Required (owner or admin only)

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | uuid | Feedback ID |

**Response:** Updated feedback object.

---

### DELETE `/feedback/<uuid:id>/`
Delete a feedback.

**Authentication:** Required (owner or admin only)

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | uuid | Feedback ID |

**Response:** 204 No Content

---

## Moderation Endpoints (Admin Only)

### GET `/feedback/moderation/`
List all feedbacks for moderation.

**Authentication:** Required (Admin role only)

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number |
| `page_size` | integer | Items per page |
| `moderation_status` | string | Filter by moderation status |

**Response:** Paginated list of all feedbacks (any status).

---

### PATCH `/feedback/moderation/<uuid:id>/`
Update moderation status of a feedback.

**Authentication:** Required (Admin role only)

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | uuid | Feedback ID |

**Request Body:**
| Field | Type | Description |
|-------|------|-------------|
| `status` | string | New moderation status (e.g., `approved`, `rejected`) |
| `moderation_reason` | string | Reason for moderation decision |

**Response:** Updated feedback object with `moderated_by` and `moderated_at` fields.

---

## Comment Endpoints

### GET `/feedback/<uuid:feedback_id>/comments/`
List all comments for a specific feedback.

**Authentication:** None required

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `feedback_id` | uuid | Feedback ID |

**Response:** Paginated list of comments ordered by creation date.

---

### POST `/feedback/<uuid:feedback_id>/comments/`
Create a new comment on a feedback.

**Authentication:** Required (JWT cookie)

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `feedback_id` | uuid | Feedback ID |

**Request Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `content` | string | Yes | Comment content |

**Response:** Created comment object (status: 201)

---

### GET `/feedback/comments/<uuid:id>/`
Retrieve a single comment.

**Authentication:** None required

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | uuid | Comment ID |

**Response:** Comment object.

---

### PUT/PATCH `/feedback/comments/<uuid:id>/`
Update a comment.

**Authentication:** Required (owner or admin only)

**Response:** Updated comment object.

---

### DELETE `/feedback/comments/<uuid:id>/`
Delete a comment.

**Authentication:** Required (owner or admin only)

**Response:** 204 No Content

---

## Like Endpoints

### POST `/feedback/<uuid:feedback_id>/like/`
Toggle like on a feedback (like if not liked, unlike if already liked).

**Authentication:** Required (JWT cookie)

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `feedback_id` | uuid | Feedback ID |

**Response:**
```/dev/null/response.json#L1-4
{
  "liked": true,
  "likes_count": 42
}
```
- Returns `201 Created` when liked
- Returns `200 OK` when unliked

---

### GET `/feedback/<uuid:feedback_id>/likes/`
List all users who liked a specific feedback.

**Authentication:** None required

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `feedback_id` | uuid | Feedback ID |

**Response:** Paginated list of like objects with user information.

---

## Attachment Endpoints

### POST `/feedback/<uuid:feedback_id>/attachments/`
Upload an attachment for a feedback.

**Authentication:** Required (owner or admin only)

**Content-Type:** `multipart/form-data`

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `feedback_id` | uuid | Feedback ID |

**Request Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | file | Yes | File to upload |

**Response:** Created attachment object (status: 201)

---

### DELETE `/feedback/attachments/<uuid:id>/`
Delete an attachment.

**Authentication:** Required (owner or admin only)

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | uuid | Attachment ID |

**Response:** 204 No Content

---

## Authentication Notes

All authenticated endpoints require a valid JWT token stored in cookies (set by the auth-service at `/api/auth/token/`). Do **not** use the `Authorization` header—tokens are read from cookies automatically.

## Error Responses

| Status Code | Description |
|-------------|-------------|
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Missing or invalid JWT token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 500 | Internal Server Error |

