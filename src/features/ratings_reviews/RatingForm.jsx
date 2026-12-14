// Features : Ratings
// Owner : 2416443 @ Dinie
//Function : Allows students to submit a 1–5 star rating  and write a short review after collecting their order.

import { useState } from "react";
import { useAuth } from "../../hooks/useAuth.js";
import { MAX_COMMENT_LENGTH, submitReview } from "./reviewsService.js";
import "./ratings.css";

// Props:
//   order        the collected order being reviewed
//   onSubmitted  called after the review is saved
//   onCancel     called when the student closes the form
function RatingForm({ order, onSubmitted, onCancel }) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const shown = hover || rating;

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    if (rating === 0) {
      setError("Choose a rating from 1 to 5 stars.");
      return;
    }
    if (comment.trim().length === 0) {
      setError("Write a short review before you submit.");
      return;
    }

    setBusy(true);
    try {
      await submitReview({ order, user, rating, comment });
      onSubmitted?.();
    } catch (err) {
      setError(err.message || "Could not save your review.");
      setBusy(false);
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit} noValidate>
      <p className="cart-name">How was your order?</p>

      <div
        className="star-picker"
        role="radiogroup"
        aria-label="Rating"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className={`star-btn ${n <= shown ? "is-on" : ""}`}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
          >
            ★
          </button>
        ))}
      </div>

      <label htmlFor={`comment-${order.id}`}>Your review</label>
      <textarea
        id={`comment-${order.id}`}
        rows={3}
        maxLength={MAX_COMMENT_LENGTH}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Tell other students about the food and the service."
      />
      <p className="muted review-count">
        {comment.length}/{MAX_COMMENT_LENGTH}
      </p>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      <div className="review-actions">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Submitting…" : "Submit review"}
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default RatingForm;
