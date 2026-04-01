import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Feedback.module.css";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ThumbUpAltOutlinedIcon from "@mui/icons-material/ThumbUpAltOutlined";
import ThumbUpIcon from "@mui/icons-material/ThumbUp";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import SendIcon from "@mui/icons-material/Send";
import CloseIcon from "@mui/icons-material/Close";

import avatarImg from "../../../../src/assets/avatar/cow.jpg";
import apiClient from "../../../services/apiClient";
import { uploadAttachments } from "../../../services/attachmentService";
import { getUserDisplayInfo } from "../../../services/userService";
import { useUser } from "../../../context/UserContext";
import { VIETNAM_PROVINCES, getProvinceName } from "../../../config/vietnam-province"; 

interface User {
  id?: string;
  name: string;
  avatar?: string;
  avatarUrl?: string | null;
  role?: string;
}

interface Comment {
  id: string;
  user: User;
  text: string;
  timestamp: string;
}

interface FeedbackPost {
  id: string;
  title: string;
  content: string;
  category: string;
  location?: string;
  user: User;
  timestamp: string;
  image?: string;
  likes: number;
  liked: boolean;
  commentsCount: number;
  comments: Comment[];
  commentsLoaded?: boolean;
}

const categoryClass = (cat: string) => {
  if (cat === "Hazard") return styles["cat-Hazard"];
  if (cat === "UI/System") return styles["cat-System"];
  if (cat === "Forecast") return styles["cat-Forecast"];
  return styles["cat-System"];
};

const timeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return "Just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

const fetchFeedbackAvatars = async (
  feedbacks: FeedbackPost[],
  setPosts: React.Dispatch<React.SetStateAction<FeedbackPost[]>>
) => {
  for (const feedback of feedbacks) {
    if (feedback.user.id) {
      getUserDisplayInfo(feedback.user.id).then((info) => {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === feedback.id
              ? {
                  ...p,
                  user: {
                    ...p.user,
                    name: info.name || p.user.name,
                    avatar: info.avatarInitial || p.user.avatar,
                    avatarUrl: info.avatarUrl,
                  },
                }
              : p
          )
        );
      });
    }

    // Fetch avatars for comments as well
    if (feedback.comments && feedback.comments.length > 0) {
      feedback.comments.forEach((comment) => {
        if (comment.user.id) {
          getUserDisplayInfo(comment.user.id).then((info) => {
            setPosts((prev) =>
              prev.map((p) =>
                p.id === feedback.id
                  ? {
                      ...p,
                      comments: p.comments.map((c) =>
                        c.id === comment.id
                          ? {
                              ...c,
                              user: {
                                ...c.user,
                                name: info.name || c.user.name,
                                avatar: info.avatarInitial || c.user.avatar,
                                avatarUrl: info.avatarUrl,
                              },
                            }
                          : c
                      ),
                    }
                  : p
              )
            );
          });
        }
      });
    }
  }
};

const Feedback: React.FC = () => {
  // --- LẤY THÔNG TIN USER ĐANG ĐĂNG NHẬP ---
  const { user } = useUser();
  const currentUserName = user ? `${user.first_name} ${user.last_name}`.trim() || "Unknown" : "Unknown User";
  const currentUserAvatar = user?.avatar_url && user.avatar_url.trim() !== "" ? user.avatar_url : avatarImg;
  const currentUserId = user?.id;
  // -----------------------------------------

  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const [posts, setPosts] = useState<FeedbackPost[]>([]);
  const [loading, setLoading] = useState(false);

  const [sortBy, setSortBy] = useState<"newest" | "hottest" | "your">("newest");
  const [newComments, setNewComments] = useState<Record<string, string>>({});
  
  const categoryValueMap: Record<string, string> = {
    "Hazard": "hazard",
    "UI/System": "system",
    "Forecast": "forecast",
  };
  
  const [newPostText, setNewPostText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Hazard");
  const [locationCode, setLocationCode] = useState<string>("");
  const [showLocation, setShowLocation] = useState(false);
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      let url = "/feedback/";
      const params: any = {};
      if (sortBy === "hottest") params.sort = "popular";
      else if (sortBy === "your") url = "/feedback/me/";
      else params.sort = "newest";

      const res = await apiClient.get<any>(url, { params });
      const items = res.data.results || res.data;

      const formattedPosts: FeedbackPost[] = items.map((item: any) => ({
        id: item.id,
        title: item.title,
        content: item.text || item.content,
        category: item.subject_type,
        location: item.location_code ? getProvinceName(item.location_code) : undefined,
        user: {
          id: item.author_id,
          name: item.author_name_snapshot || item.author?.username || "Unknown User",
          avatar: "U",
          avatarUrl: null,
          role: item.author_role || "Citizen",
        },
        timestamp: item.created_at ? timeAgo(item.created_at) : "Recently",
        image: item.attachments?.[0]?.file_url || null,
        likes: item.likes_count || 0,
        liked: item.is_liked_by_user || false,
        commentsCount: item.comments_count || (item.comments ? item.comments.length : 0),
        comments: (item.comments || []).map((c: any) => ({
          id: c.id,
          user: {
            id: c.author_id,
            name: c.author_name_snapshot || c.author?.username || "Unknown",
            avatar: "U",
            avatarUrl: null,
          },
          text: c.text || c.content,
          timestamp: c.created_at ? timeAgo(c.created_at) : "Recently",
        })),
        commentsLoaded: true,
      }));
      
      setPosts(formattedPosts);
      fetchFeedbackAvatars(formattedPosts, setPosts);

    } catch (error: any) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        navigate("/login", { replace: true });
        return;
      }
      console.error("Error fetching feedbacks:", error);
    } finally {
      setLoading(false);
    }
  }, [sortBy, navigate]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const loadCommentsForPost = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (post?.commentsLoaded) return;
    try {
      const res = await apiClient.get<any>(`/feedback/${postId}/comments/`);
      const commentsData = res.data.results || res.data;
      
      const formattedComments: Comment[] = commentsData.map((c: any) => ({
        id: c.id,
        user: {
          id: c.author_id,
          name: c.author_name_snapshot || c.author?.username || "Unknown",
          avatar: "U",
          avatarUrl: null,
        },
        text: c.text || c.content,
        timestamp: c.created_at ? timeAgo(c.created_at) : "Recently",
      }));

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: formattedComments, commentsLoaded: true } : p
        )
      );

      formattedComments.forEach(comment => {
        if (comment.user.id) {
          getUserDisplayInfo(comment.user.id).then((info) => {
            setPosts((prev) =>
              prev.map((p) =>
                p.id === postId
                  ? {
                      ...p,
                      comments: p.comments.map(c => 
                        c.id === comment.id 
                          ? { ...c, user: { ...c.user, name: info.name, avatar: info.avatarInitial, avatarUrl: info.avatarUrl } } 
                          : c
                      )
                    }
                  : p
              )
            );
          });
        }
      });

    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const toggleLike = async (id: string) => {
    try {
      const res = await apiClient.post<any>(`/feedback/${id}/like/`);
      const { liked, likes_count } = res.data;
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, liked: liked, likes: likes_count } : p))
      );
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  const addCommentToPost = async (postId: string) => {
    const text = (newComments[postId] || "").trim();
    if (!text) return;
    try {
      const res = await apiClient.post<any>(`/feedback/${postId}/comments/`, {
        feedback: postId,
        text: text,
      });
      const newC = res.data;
      
      // Sử dụng ngay dữ liệu thật từ UserContext
      const commentObj: Comment = {
        id: newC.id || Date.now().toString(),
        user: {
          id: currentUserId ? String(currentUserId) : "",
          name: currentUserName,
          avatar: currentUserName.charAt(0).toUpperCase(),
          avatarUrl: user?.avatar_url || null,
        },
        text: newC.text || newC.content || text,
        timestamp: "Just now",
      };
      
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: [...p.comments, commentObj], commentsCount: p.commentsCount + 1 }
            : p
        )
      );
      setNewComments((prev) => ({ ...prev, [postId]: "" }));

    } catch (error: any) {
      console.error("Error posting comment:", error);
      if (error.response?.data) {
        console.error("Server validation error:", error.response.data);
        alert("Gửi bình luận thất bại. Lỗi từ server: " + JSON.stringify(error.response.data));
      }
    }
  };

  const createPost = async () => {
      if (!newPostText.trim()) {
        alert("Please enter your feedback.");
        return;
      }
      if (!locationCode) {
        alert("Please select a location for your feedback.");
        setShowLocation(true); // Tự động mở khung chọn vị trí nếu user quên
        return;
      }
  
      const formData = new FormData();
      formData.append("text", newPostText.trim());
      formData.append("subject_type", categoryValueMap[selectedCategory]);
      formData.append("location_code", locationCode);
  
      try {
        const response = await apiClient.post("/feedback/", formData, {
          transformRequest: [(data: any, headers: any) => {
            delete headers["Content-Type"];
            delete headers["content-type"];
            return data;
          }],
        });
  
        const createdFeedbackId = (response.data as any).id;
  
        if (imageFile && createdFeedbackId) {
          try {
            await uploadAttachments(
              [imageFile],
              "feedback", 
              createdFeedbackId
            );
          } catch (uploadError) {
            console.error("Lỗi khi chạy uploadAttachments:", uploadError);
          }
        }
  
        setNewPostText("");
        setLocationCode("");
        setShowLocation(false);
        removeImage();
        
        fetchPosts();
      } catch (error: any) {
        console.error("Error creating post:", error);
        if (error.response?.data) {
          alert("Lỗi từ server: " + JSON.stringify(error.response.data));
        }
      }
    };

  const renderAvatar = (userToRender: User, size: number = 36) => {
    if (userToRender.avatarUrl) {
      return (
        <img 
          src={userToRender.avatarUrl} 
          alt={userToRender.name} 
          style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover" }} 
          loading="lazy" 
        />
      );
    }
    return (
      <div style={{ 
        width: size, height: size, borderRadius: "50%", 
        backgroundColor: "#1b7b4f", color: "white", 
        display: "flex", alignItems: "center", justifyContent: "center", 
        fontWeight: "bold", fontSize: size * 0.4
      }}>
        {userToRender.avatar || userToRender.name?.charAt(0)?.toUpperCase() || "U"}
      </div>
    );
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageTitle}>Feedback Feed</div>

      {/* --- FORM TẠO BÀI VIẾT --- */}
      <div className={`${styles.card} ${styles.postCard} ${styles.createFull}`}>
        <div className={styles.createRow} style={{ alignItems: 'flex-start' }}>
          {/* Avatar User thực */}
          <img src={currentUserAvatar} alt="avatar" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", marginRight: 12 }} />
          
          <div className={styles.inputBox} style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
            <textarea
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder={`What's on your mind, ${user?.first_name || 'there'}?`}
              rows={3}
              style={{ width: '100%', border: 'none', outline: 'none', resize: 'none', fontFamily: 'inherit', marginTop: '4px' }}
            />
            
            {/* Hiển thị dropdown chọn Vị trí nếu toggle */}
            {showLocation && (
              <div className={styles.locationInputWrapper}>
                <LocationOnOutlinedIcon style={{ fontSize: 18, color: "#d32f2f" }} />
                <select
                  value={locationCode}
                  onChange={(e) => setLocationCode(e.target.value)}
                  className={styles.locationSelect}
                  style={{ color: locationCode ? '#000' : '#888' }}
                >
                  <option value="" disabled>Select a province/city</option>
                  {VIETNAM_PROVINCES.map((province) => (
                    <option key={province.code} value={province.code} style={{ color: '#000' }}>
                      {province.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {imagePreview && (
              <div style={{ position: 'relative', width: 'fit-content', marginTop: 8 }}>
                <img src={imagePreview} alt="Preview" style={{ maxHeight: 150, borderRadius: 8 }} />
                <button 
                  onClick={removeImage}
                  style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.5)', color: '#fff', border: 'none', borderRadius: '50%', cursor: 'pointer', padding: 2 }}
                >
                  <CloseIcon fontSize="small" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className={styles.createFooter}>
          <div className={styles.pillRow}>
            <input 
              type="file" 
              accept="image/*" 
              ref={fileInputRef} 
              style={{ display: "none" }} 
              onChange={handleImageChange}
            />
            <ImageOutlinedIcon 
              style={{ color: "#666", cursor: "pointer" }} 
              onClick={() => fileInputRef.current?.click()} 
            />
            <LocationOnOutlinedIcon 
              style={{ color: showLocation ? "#1b7b4f" : "#666", cursor: "pointer" }} 
              onClick={() => setShowLocation(!showLocation)} 
            />
            
            <div style={{ width: 8 }} />
            <div style={{ fontSize: 12, color: "#666" }}>Category</div>
            <div className={styles.pillRow}>
              {["Hazard", "UI/System", "Forecast"].map((cat) => (
                <div
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`${styles.pill} ${selectedCategory === cat ? styles.active : ""}`}
                >
                  {cat}
                </div>
              ))}
            </div>
          </div>
          <div>
            <button className={styles.postBtn} onClick={createPost}>
              Post
            </button>
          </div>
        </div>
      </div>

      {/* Sort controls */}
      <div className={styles.filterRow} style={{ marginTop: 12, marginBottom: 12 }}>
        <div className={styles.filterLabel}>Sort by:</div>
        <button onClick={() => setSortBy("newest")} className={`${styles.filterTag} ${sortBy === "newest" ? styles.active : ""}`}>Newest</button>
        <button onClick={() => setSortBy("hottest")} className={`${styles.filterTag} ${sortBy === "hottest" ? styles.active : ""}`}>Hottest</button>
        <button onClick={() => setSortBy("your")} className={`${styles.filterTag} ${sortBy === "your" ? styles.active : ""}`}>Your feedback</button>
      </div>

      {/* --- FEED --- */}
      <div className={styles.feed}>
        {loading && <div style={{textAlign: "center", padding: 20}}>Loading feedbacks...</div>}
        {!loading && posts.length === 0 && (
          <div style={{textAlign: "center", padding: 20, color: "#666"}}>No feedbacks found.</div>
        )}

        {posts.map((post) => (
          <div key={post.id} className={styles.postRow}>
            <div className={`${styles.card} ${styles.postCard} ${styles.postCardFull}`}>
              <div className={styles.postInner}>
                <div className={styles.postMain} onClick={() => loadCommentsForPost(post.id)}>
                  
                  {/* --- HEADER BÀI VIẾT --- */}
                  <div className={styles.postHeader}>
                    <div className={styles.userMeta} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {renderAvatar(post.user, 48)}
                      <div>
                        <div className={styles.userName}>{post.user.name}</div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <div className={styles.userRole}>{post.user.role}</div> 
                          <div className={styles.time}>{post.timestamp}</div>
                        </div>
                      </div>
                    </div>
                    {/* VÙNG HIỂN THỊ TAGS (Category + Location) */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                      <div className={styles.categoryTag + " " + categoryClass(post.category)}>
                        {post.category}
                      </div>
                      
                      {post.location && (
                        <div className={styles.locationTag}>
                          <LocationOnOutlinedIcon style={{ fontSize: 14 }} />
                          {post.location}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    {post.title && <h3 style={{ margin: "10px 0 0 0", fontSize: "16px" }}>{post.title}</h3>}
                    <div style={{ whiteSpace: "pre-wrap", marginTop: "10px", marginBottom: "10px" }}>
                      {post.content}
                    </div>
                    {post.image && (
                      <img src={post.image} className={styles.postImage} alt="post" loading="lazy" />
                    )}
                  </div>

                  <div className={styles.postFooter}>
                    <div
                      onClick={(e) => { e.stopPropagation(); toggleLike(post.id); }}
                      className={`${styles.btnInline} ${post.liked ? styles.active : ""}`}
                    >
                      {post.liked ? <ThumbUpIcon fontSize="small" /> : <ThumbUpAltOutlinedIcon fontSize="small" />} 
                      <span>{post.likes}</span>
                    </div>
                    <div
                      onClick={(e) => { e.stopPropagation(); loadCommentsForPost(post.id); }}
                      className={styles.btnInline}
                    >
                      <ChatBubbleOutlineIcon fontSize="small" /> 
                      <span>{post.commentsCount || post.comments.length}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.verticalDivider} />

                <div className={styles.postComments}>
                  <div className={styles.commentsInner}>
                    <div className={styles.commentsTitle}>
                      Comments ({post.commentsCount || post.comments.length})
                    </div>
                    <div className={styles.commentsBox}>
                      {post.comments.length === 0 && post.commentsLoaded && (
                        <div style={{ fontSize: 13, color: '#999', padding: '10px 0' }}>No comments yet.</div>
                      )}
                      
                      {/* --- DANH SÁCH COMMENT --- */}
                      {post.comments.map((c) => (
                        <div key={c.id} className={styles.commentRow} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                          {renderAvatar(c.user, 36)}
                          <div>
                            <div style={{ fontWeight: 700 }}>
                              {c.user.name} <span style={{fontSize: '0.8em', color: '#888', fontWeight: 'normal', marginLeft: 6}}>{c.timestamp}</span>
                            </div>
                            <div className={styles.commentBubble}>{c.text}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ height: 12 }} />
                    <div className={styles.commentInput} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {/* Avatar User thực ở phần Comment */}
                      <img src={currentUserAvatar} alt="you" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
                      <input
                        placeholder="What do you think?"
                        value={newComments[post.id] || ""}
                        onChange={(e) => setNewComments((prev) => ({ ...prev, [post.id]: e.target.value }))}
                        onKeyDown={(e) => { if (e.key === 'Enter') addCommentToPost(post.id); }}
                        style={{ flex: 1 }}
                      />
                      <button onClick={() => addCommentToPost(post.id)} style={{ background: "transparent", border: "none", cursor: "pointer" }}>
                        <SendIcon style={{ color: "#1b7b4f" }} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Feedback;