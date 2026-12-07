"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FEED_TOPIC_MAX_LENGTH } from "@/lib/admin";
import { api } from "@/lib/api";
import { categories, label, sensitive } from "@/lib/complaints/workflow";
import { useResource } from "@/hooks/useResource";
import { useText } from "@/hooks/useText";
import { Notice } from "../ui/PortalUI";

const ADMIN_FEED_URL = "/api/admin/feed";

function validatePostDraft(category, topic) {
  if (!categories.includes(category)) {
    return "Choose a complaint type.";
  }

  const trimmedTopic = typeof topic === "string" ? topic.trim() : "";
  if (!trimmedTopic || topic.length > FEED_TOPIC_MAX_LENGTH) {
    return "Enter a post of up to 1,200 characters.";
  }

  if (sensitive(trimmedTopic)) {
    return "Remove credentials or card details before publishing.";
  }

  return "";
}

// Admin section for publishing and managing standalone cyber safety awareness posts.
export default function AdminFeed() {
  const { lang, w, t } = useText();
  const { data, setData, error: loadError, reload } = useResource(ADMIN_FEED_URL, {
    timeoutMs: 10_000,
  });

  const [selectedCategory, setSelectedCategory] = useState("");
  const [postTopic, setPostTopic] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [createError, setCreateError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  // Keep edit fields separate so switching to an existing post preserves the new-post draft.
  const [editingPostId, setEditingPostId] = useState(null);
  const [editCategory, setEditCategory] = useState("");
  const [editTopic, setEditTopic] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  const [pendingDeletePost, setPendingDeletePost] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteDialogRef = useRef(null);

  const posts = Array.isArray(data?.posts) ? data.posts : [];
  const localeCode = lang === "hi-Latn" ? "en-IN" : `${lang}-IN`;

  // Publish a new awareness post after checking category, length, and obvious sensitive patterns.
  async function handlePublishPost(event) {
    event.preventDefault();
    if (isPublishing) {
      return;
    }

    const validationError = validatePostDraft(selectedCategory, postTopic);
    if (validationError) {
      setCreateError(validationError);
      setStatusMessage("");
      return;
    }

    setIsPublishing(true);
    setCreateError("");
    setStatusMessage("");

    try {
      const result = await api(ADMIN_FEED_URL, "POST", {
        category: selectedCategory,
        topic: postTopic.trim(),
      });

      setSelectedCategory("");
      setPostTopic("");
      setStatusMessage(
        t(
          "Published to the community feed.",
          "सामुदायिक फ़ीड में प्रकाशित हुआ।",
          "ਭਾਈਚਾਰਕ ਫੀਡ ਵਿੱਚ ਪ੍ਰਕਾਸ਼ਿਤ ਹੋਇਆ।",
          "Community feed mein publish ho gaya."
        )
      );

      if (result?.post) {
        setData({
          posts: [result.post, ...posts],
        });
      } else {
        reload();
      }
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setIsPublishing(false);
    }
  }

  function handleStartEdit(post) {
    setEditingPostId(post.id);
    setEditCategory(post.category);
    setEditTopic(post.topic);
    setEditError("");
    setStatusMessage("");
  }

  function handleCancelEdit() {
    setEditingPostId(null);
    setEditCategory("");
    setEditTopic("");
    setEditError("");
  }

  // Save edits to an existing administrative awareness post.
  async function handleSaveEdit(event, postId) {
    event.preventDefault();
    if (isSavingEdit) {
      return;
    }

    const validationError = validatePostDraft(editCategory, editTopic);
    if (validationError) {
      setEditError(validationError);
      return;
    }

    setIsSavingEdit(true);
    setEditError("");

    try {
      const result = await api(ADMIN_FEED_URL, "PATCH", {
        id: postId,
        category: editCategory,
        topic: editTopic.trim(),
      });

      if (result?.post) {
        setData({
          posts: posts.map((item) => {
            if (item.id !== postId) {
              return item;
            }
            return {
              ...item,
              ...result.post,
            };
          }),
        });
      } else {
        reload();
      }

      handleCancelEdit();
      setStatusMessage(w("saved"));
    } catch (err) {
      setEditError(err.message);
    } finally {
      setIsSavingEdit(false);
    }
  }

  function handleRequestDelete(post) {
    setPendingDeletePost(post);
    setDeleteError("");
    deleteDialogRef.current?.showModal();
  }

  function handleCloseDeleteDialog() {
    if (isDeleting) {
      return;
    }
    deleteDialogRef.current?.close();
    setPendingDeletePost(null);
    setDeleteError("");
  }

  // Delete an administrative awareness post only after explicit confirmation.
  async function handleConfirmDelete() {
    if (isDeleting || !pendingDeletePost) {
      return;
    }

    const postId = pendingDeletePost.id;
    setIsDeleting(true);
    setDeleteError("");

    try {
      await api(ADMIN_FEED_URL, "DELETE", { id: postId });
      setData({
        posts: posts.filter((item) => item.id !== postId),
      });
      if (editingPostId === postId) {
        handleCancelEdit();
      }
      deleteDialogRef.current?.close();
      setPendingDeletePost(null);
      setStatusMessage(
        t(
          "Awareness post deleted.",
          "जागरूकता पोस्ट हटा दी गई।",
          "ਜਾਗਰੂਕਤਾ ਪੋਸਟ ਹਟਾ ਦਿੱਤੀ ਗਈ।",
          "Awareness post delete ho gayi."
        )
      );
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="stack" aria-labelledby="admin-feed-title">
      <h2 id="admin-feed-title" tabIndex={-1}>{w("adminPublishPost")}</h2>

      <p>
        {t(
          "Anyone can read this post. Share general guidance and leave out personal details. Automatic checks catch common card or credential patterns, not every private detail—review your text before publishing.",
          "यह पोस्ट सभी पढ़ सकते हैं। सामान्य सलाह दें और निजी विवरण हटा दें। स्वचालित जाँच सामान्य कार्ड या पासवर्ड पैटर्न पकड़ती है, हर निजी जानकारी नहीं—प्रकाशित करने से पहले पाठ जाँचें।",
          "ਇਹ ਪੋਸਟ ਹਰ ਕੋਈ ਪੜ੍ਹ ਸਕਦਾ ਹੈ। ਆਮ ਸਲਾਹ ਦਿਓ ਅਤੇ ਨਿੱਜੀ ਵੇਰਵੇ ਛੱਡ ਦਿਓ। ਆਟੋਮੈਟਿਕ ਜਾਂਚ ਸਿਰਫ਼ ਆਮ ਕਾਰਡ ਜਾਂ ਪਾਸਵਰਡ ਪੈਟਰਨ ਫੜਦੀ ਹੈ, ਹਰ ਨਿੱਜੀ ਵੇਰਵਾ ਨਹੀਂ—ਪ੍ਰਕਾਸ਼ਿਤ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਪਾਠ ਜ਼ਰੂਰ ਜਾਂਚੋ।",
          "Yeh post koi bhi padh sakta hai. Aam salah dein aur private details hata dein. Automatic checks sirf common card ya password patterns pakadte hain, har private detail nahi—publish karne se pehle apna text zaroor check karein."
        )}
      </p>

      <form className="card stack" onSubmit={handlePublishPost}>
        <label className="portal-field">
          {t("Complaint type", "शिकायत का प्रकार", "ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ", "Complaint type")}
          <select
            name="category"
            required
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value);
              setCreateError("");
            }}
            disabled={isPublishing}
          >
            <option value="" disabled>
              {t("Choose a type", "प्रकार चुनें", "ਕਿਸਮ ਚੁਣੋ", "Category chunein")}
            </option>
            {categories.map((id) => (
              <option key={id} value={id}>
                {label(id, lang)}
              </option>
            ))}
          </select>
        </label>

        <label className="portal-field">
          {t("Post text", "पोस्ट का पाठ", "ਪੋਸਟ ਦਾ ਪਾਠ", "Post text")}
          <textarea
            name="topic"
            rows={4}
            required
            maxLength={FEED_TOPIC_MAX_LENGTH}
            value={postTopic}
            onChange={(event) => {
              setPostTopic(event.target.value);
              setCreateError("");
            }}
            disabled={isPublishing}
          />
          <span className="admin-char-count">
            {postTopic.length} / {FEED_TOPIC_MAX_LENGTH}
          </span>
        </label>

        <div className="portal-actions">
          <button
            className="portal-primary"
            type="submit"
            disabled={isPublishing}
          >
            {isPublishing
              ? t(
                  "Publishing...",
                  "प्रकाशित हो रहा है...",
                  "ਪ੍ਰਕਾਸ਼ਿਤ ਹੋ ਰਿਹਾ ਹੈ...",
                  "Publish ho raha hai..."
                )
              : t(
                  "Publish to feed",
                  "फ़ीड में प्रकाशित करें",
                  "ਫੀਡ ਵਿੱਚ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ",
                  "Feed mein publish karein"
                )}
          </button>

          <Link href="/awareness?view=feed">
            {t(
              "View community feed",
              "सामुदायिक फ़ीड देखें",
              "ਭਾਈਚਾਰਕ ਫੀਡ ਵੇਖੋ",
              "Community feed dekhein"
            )}
          </Link>
        </div>
      </form>

      <Notice error={createError} />

      {statusMessage && <p role="status">{statusMessage}</p>}

      <div className="stack">
        <h3>
          {t(
            "Your awareness posts",
            "आपकी जागरूकता पोस्ट",
            "ਤੁਹਾਡੀਆਂ ਜਾਗਰੂਕਤਾ ਪੋਸਟਾਂ",
            "Aapki awareness posts"
          )}
        </h3>

        <Notice error={loadError} onRetry={reload} />

        {!data && !loadError && (
          <p role="status">{w("adminPostsLoading")}</p>
        )}

        {data && posts.length === 0 && (
          <p className="portal-safety-tip">
            {t(
              "You have not published any administrative awareness posts yet.",
              "आपने अभी तक कोई प्रशासनिक जागरूकता पोस्ट प्रकाशित नहीं की है।",
              "ਤੁਸੀਂ ਹਾਲੇ ਤੱਕ ਕੋਈ ਪ੍ਰਬੰਧਕੀ ਜਾਗਰੂਕਤਾ ਪੋਸਟ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਕੀਤੀ।",
              "Aapne abhi tak koi admin awareness post publish nahi ki hai."
            )}
          </p>
        )}

        {posts.length > 0 && (
          <ul className="admin-post-list">
            {posts.map((post) => {
              const isEditing = editingPostId === post.id;
              const sharedDate = new Date(post.sharedAt).toLocaleDateString(localeCode);

              return (
                <li key={post.id} className="card stack">
                  {isEditing ? (
                    <form
                      className="stack"
                      onSubmit={(event) => handleSaveEdit(event, post.id)}
                    >
                      <label className="portal-field">
                        {t("Complaint type", "शिकायत का प्रकार", "ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ", "Complaint type")}
                        <select
                          value={editCategory}
                          onChange={(event) => {
                            setEditCategory(event.target.value);
                            setEditError("");
                          }}
                          disabled={isSavingEdit}
                          required
                        >
                          {categories.map((id) => (
                            <option key={id} value={id}>
                              {label(id, lang)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="portal-field">
                        {t("Post text", "पोस्ट का पाठ", "ਪੋਸਟ ਦਾ ਪਾਠ", "Post text")}
                        <textarea
                          rows={4}
                          required
                          maxLength={FEED_TOPIC_MAX_LENGTH}
                          value={editTopic}
                          onChange={(event) => {
                            setEditTopic(event.target.value);
                            setEditError("");
                          }}
                          disabled={isSavingEdit}
                        />
                        <span className="admin-char-count">
                          {editTopic.length} / {FEED_TOPIC_MAX_LENGTH}
                        </span>
                      </label>

                      <Notice error={editError} />

                      <div className="portal-actions">
                        <button
                          className="portal-primary"
                          type="submit"
                          disabled={isSavingEdit}
                        >
                          {isSavingEdit
                            ? w("saving")
                            : t("Save changes", "बदलाव सहेजें", "ਤਬਦੀਲੀਆਂ ਸੰਭਾਲੋ", "Changes save karein")}
                        </button>

                        <button
                          className="portal-secondary"
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={isSavingEdit}
                        >
                          {t("Cancel", "रद्द करें", "ਰੱਦ ਕਰੋ", "Cancel")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="admin-post-meta">
                        <span className="portal-pill">{label(post.category, lang)}</span>
                        <span>{sharedDate}</span>
                        <span>
                          {t(
                            `Helpful ${post.upvotes ?? 0} · Not helpful ${post.downvotes ?? 0}`,
                            `उपयोगी ${post.upvotes ?? 0} · अनुपयोगी ${post.downvotes ?? 0}`,
                            `ਮਦਦਗਾਰ ${post.upvotes ?? 0} · ਮਦਦਗਾਰ ਨਹੀਂ ${post.downvotes ?? 0}`,
                            `Helpful ${post.upvotes ?? 0} · Not helpful ${post.downvotes ?? 0}`
                          )}
                        </span>
                      </div>

                      <p className="admin-post-topic">{post.topic}</p>

                      <div className="portal-actions">
                        <button
                          className="portal-secondary"
                          type="button"
                          onClick={() => handleStartEdit(post)}
                        >
                          {t("Edit post", "पोस्ट संपादित करें", "ਪੋਸਟ ਸੋਧੋ", "Post edit karein")}
                        </button>

                        <button
                          className="portal-danger"
                          type="button"
                          onClick={() => handleRequestDelete(post)}
                        >
                          {t("Delete post", "पोस्ट हटाएँ", "ਪੋਸਟ ਹਟਾਓ", "Post delete karein")}
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <dialog
        ref={deleteDialogRef}
        className="admin-confirm-dialog stack"
        aria-labelledby="admin-delete-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          handleCloseDeleteDialog();
        }}
      >
        <h3 id="admin-delete-dialog-title">
          {t(
            "Delete awareness post?",
            "जागरूकता पोस्ट हटाएँ?",
            "ਜਾਗਰੂਕਤਾ ਪੋਸਟ ਹਟਾਈਏ?",
            "Awareness post delete karein?"
          )}
        </h3>

        <p>
          {t(
            "This removes the post from the community feed permanently.",
            "इससे यह पोस्ट सामुदायिक फ़ीड से स्थायी रूप से हट जाएगी।",
            "ਇਸ ਨਾਲ ਇਹ ਪੋਸਟ ਭਾਈਚਾਰਕ ਫੀਡ ਤੋਂ ਪੱਕੇ ਤੌਰ ’ਤੇ ਹਟ ਜਾਵੇਗੀ।",
            "Isse yeh post community feed se hamesha ke liye hat jayegi."
          )}
        </p>

        <Notice error={deleteError} />

        <div className="portal-actions">
          <button
            className="portal-secondary"
            type="button"
            onClick={handleCloseDeleteDialog}
            disabled={isDeleting}
          >
            {t("Cancel", "रद्द करें", "ਰੱਦ ਕਰੋ", "Cancel")}
          </button>

          <button
            className="portal-danger"
            type="button"
            onClick={handleConfirmDelete}
            disabled={isDeleting}
          >
            {isDeleting
              ? t("Deleting...", "हटाया जा रहा है...", "ਹਟਾਇਆ ਜਾ ਰਿਹਾ ਹੈ...", "Delete ho raha hai...")
              : t("Confirm delete", "हटाने की पुष्टि करें", "ਹਟਾਉਣ ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ", "Delete confirm karein")}
          </button>
        </div>
      </dialog>
    </section>
  );
}
