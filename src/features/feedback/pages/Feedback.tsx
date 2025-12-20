import React, { useState, useMemo } from "react";
import styles from "./Feedback.module.css";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ThumbUpAltOutlinedIcon from "@mui/icons-material/ThumbUpAltOutlined";
import ThumbUpIcon from "@mui/icons-material/ThumbUp";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import SendIcon from "@mui/icons-material/Send";

import avatarImg from "../../../../src/assets/avatar/cow.jpg";
import postImg from "../../../../src/assets/post/post.jpg";

interface Comment {
  id: string;
  user: { name: string; avatar?: string };
  text: string;
  timestamp: string;
}

interface FeedbackPost {
  id: string;
  user: { name: string; avatar?: string; role?: string };
  timestamp: string;
  createdAt?: Date;
  content: string;
  image?: string;
  category: "Hazard" | "UI/System" | "Forecast" | string;
  likes: number;
  liked?: boolean;
  comments: Comment[];
}

const initialPosts: FeedbackPost[] = [
  {
    id: "p1",
    user: { name: "Nguyen Van A", avatar: avatarImg, role: "Citizen" },
    timestamp: "2 hours ago",
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    content:
      "There is a large hole on Ly Thuong Kiet street near the market. Vehicles almost fell in.",
    image: postImg,
    category: "Hazard",
    likes: 4,
    liked: false,
    comments: [
      {
        id: "c1",
        user: { name: "Local Officer" },
        text: "Thanks for reporting, we'll inspect.",
        timestamp: "1h",
      },
    ],
  },
  {
    id: "p2",
    user: { name: "Tran Thi B", avatar: avatarImg, role: "Local Government" },
    timestamp: "1 day ago",
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    content: "The mobile app sometimes shows wrong forecast data for my area.",
    category: "UI/System",
    likes: 2,
    liked: false,
    comments: [],
  },
  {
    id: "p3",
    user: { name: "Phan C", avatar: avatarImg, role: "Citizen" },
    timestamp: "3 days ago",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    content:
      "I suggest more community campaigns to raise awareness about flood preparedness.",
    category: "Forecast",
    likes: 1,
    liked: false,
    comments: [],
  },
];

const categoryClass = (cat: string) => {
  if (cat === "Hazard") return styles["cat-Hazard"];
  if (cat === "UI/System") return styles["cat-System"];
  if (cat === "Forecast") return styles["cat-Forecast"];
  return styles["cat-System"];
};

const Feedback: React.FC = () => {
  const [posts, setPosts] = useState<FeedbackPost[]>(initialPosts);
  const currentUser = "uyhunghang";
  const [sortBy, setSortBy] = useState<"newest" | "hottest" | "your">("newest");
  const [_selectedPostId, setSelectedPostId] = useState<string | null>(
    posts[0].id,
  );
  const [newComments, setNewComments] = useState<Record<string, string>>({});
  const [newPostText, setNewPostText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Hazard");

  const filteredPosts = useMemo(() => {
    const arr = [...posts];
    if (sortBy === "newest") {
      arr.sort(
        (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
      );
    } else if (sortBy === "hottest") {
      arr.sort((a, b) => b.likes - a.likes);
    } else if (sortBy === "your") {
      arr.sort((a, b) => {
        const aIsYours = a.user.name === currentUser;
        const bIsYours = b.user.name === currentUser;
        if (aIsYours && !bIsYours) return -1;
        if (!aIsYours && bIsYours) return 1;
        return 0;
      });
    }
    return arr;
  }, [posts, sortBy]);

  const toggleLike = (id: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              liked: !p.liked,
              likes: p.liked ? p.likes - 1 : p.likes + 1,
            }
          : p,
      ),
    );
  };

  const addCommentToPost = (postId: string) => {
    const text = (newComments[postId] || "").trim();
    if (!text) return;
    const comment: Comment = {
      id: Date.now().toString(),
      user: { name: "You", avatar: avatarImg },
      text,
      timestamp: "now",
    };
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, comment] } : p,
      ),
    );
    setNewComments((prev) => ({ ...prev, [postId]: "" }));
  };

  const createPost = () => {
    if (!newPostText.trim()) return;
    const newP: FeedbackPost = {
      id: Date.now().toString(),
      user: { name: currentUser, avatar: avatarImg, role: "Citizen" },
      timestamp: "just now",
      createdAt: new Date(),
      content: newPostText.trim(),
      category: selectedCategory,
      likes: 0,
      comments: [],
    };
    setPosts((prev) => [newP, ...prev]);
    setNewPostText("");
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageTitle}>Feedback Feed</div>

      {/* Create post - full width */}
      <div className={`${styles.card} ${styles.postCard} ${styles.createFull}`}>
        <div className={styles.createRow}>
          <img src={avatarImg} alt="avatar" className={styles.avatar} />
          <div className={styles.inputBox}>
            <input
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder="Tell us about your feedback!"
            />
          </div>
        </div>
        <div className={styles.createFooter}>
          <div className={styles.pillRow}>
            <ImageOutlinedIcon style={{ color: "#666" }} />
            <LocationOnOutlinedIcon style={{ color: "#666" }} />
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
      <div
        className={styles.filterRow}
        style={{ marginTop: 12, marginBottom: 12 }}
      >
        <div className={styles.filterLabel}>Sort by:</div>
        <button
          onClick={() => setSortBy("newest")}
          className={`${styles.filterTag} ${sortBy === "newest" ? styles.active : ""}`}
        >
          Newest
        </button>
        <button
          onClick={() => setSortBy("hottest")}
          className={`${styles.filterTag} ${sortBy === "hottest" ? styles.active : ""}`}
        >
          Hottest
        </button>
        <button
          onClick={() => setSortBy("your")}
          className={`${styles.filterTag} ${sortBy === "your" ? styles.active : ""}`}
        >
          Your feedback
        </button>
      </div>

      {/* Feed: each post with its own comments column (not sticky) */}
      <div className={styles.feed}>
        {filteredPosts.map((post) => (
          <div key={post.id} className={styles.postRow}>
            <div
              className={`${styles.card} ${styles.postCard} ${styles.postCardFull}`}
            >
              <div className={styles.postInner}>
                <div
                  className={styles.postMain}
                  onClick={() => setSelectedPostId(post.id)}
                >
                  <div className={styles.postHeader}>
                    <div className={styles.userMeta}>
                      <img
                        src={post.user.avatar || avatarImg}
                        alt="u"
                        className={styles.avatar}
                        loading="lazy"
                      />
                      <div>
                        <div className={styles.userName}>{post.user.name}</div>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <div className={styles.userRole}>
                            {post.user.role || "Citizen"}
                          </div>{" "}
                          <div className={styles.time}>{post.timestamp}</div>
                        </div>
                      </div>
                    </div>
                    <div
                      className={
                        styles.categoryTag + " " + categoryClass(post.category)
                      }
                    >
                      {post.category}
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        whiteSpace: "pre-wrap",
                        marginTop: "10px",
                        marginBottom: "10px",
                      }}
                    >
                      {post.content}
                    </div>
                    {post.image && (
                      <img
                        src={post.image}
                        className={styles.postImage}
                        alt="post"
                        loading="lazy"
                      />
                    )}
                  </div>

                  <div className={styles.postFooter}>
                    <div
                      onClick={() => toggleLike(post.id)}
                      className={`${styles.btnInline} ${post.liked ? styles.active : ""}`}
                    >
                      {post.liked ? (
                        <ThumbUpIcon fontSize="small" />
                      ) : (
                        <ThumbUpAltOutlinedIcon fontSize="small" />
                      )}{" "}
                      <span>{post.likes}</span>
                    </div>
                    <div
                      onClick={() => setSelectedPostId(post.id)}
                      className={styles.btnInline}
                    >
                      <ChatBubbleOutlineIcon fontSize="small" />{" "}
                      <span>{post.comments.length}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.verticalDivider} />

                <div className={styles.postComments}>
                  <div className={styles.commentsInner}>
                    <div className={styles.commentsTitle}>
                      Comments ({post.comments.length})
                    </div>
                    <div className={styles.commentsBox}>
                      {post.comments.map((c) => (
                        <div key={c.id} className={styles.commentRow}>
                          <img
                            src={c.user?.avatar || avatarImg}
                            alt="a"
                            style={{ width: 36, height: 36, borderRadius: 999 }}
                            loading="lazy"
                          />
                          <div>
                            <div style={{ fontWeight: 700 }}>{c.user.name}</div>
                            <div className={styles.commentBubble}>{c.text}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ height: 12 }} />
                    <div className={styles.commentInput}>
                      <img
                        src={avatarImg}
                        alt="a"
                        style={{ width: 36, height: 36, borderRadius: 999 }}
                      />
                      <input
                        placeholder="What do you think?"
                        value={newComments[post.id] || ""}
                        onChange={(e) =>
                          setNewComments((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        onClick={() => addCommentToPost(post.id)}
                        style={{
                          background: "transparent",
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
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
