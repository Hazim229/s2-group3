// Features : Ratings
// Owner : 2416443 @ Dinie
//Function : Displays submitted reviews, including star ratings, comments and review dates for a vendor.

import { useEffect, useState } from "react";
import { subscribeToVendorReviews } from "./reviewsService.js";
import "./ratings.css";

export function Stars({ value }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= value ? "is-on" : ""} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

function ReviewList({ vendorId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    return subscribeToVendorReviews(
      vendorId,
      (list) => {
        setReviews(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
  }, [vendorId]);

  if (loading) return <p className="muted">Loading reviews…</p>;
  if (error)
    return (
      <p className="card error" role="alert">
        Could not load reviews: {error}
      </p>
    );
  if (reviews.length === 0)
    return (
      <p className="muted">No reviews yet. Collect an order to be the first.</p>
    );

  const average =
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <div>
      <p className="review-summary">
        <Stars value={Math.round(average)} />{" "}
        <strong>{average.toFixed(1)}</strong>{" "}
        <span className="muted">
          ({reviews.length} review{reviews.length > 1 ? "s" : ""})
        </span>
      </p>
      <ul className="review-list">
        {reviews.map((r) => (
          <li key={r.id} className="card">
            <p>
              <Stars value={r.rating} />{" "}
              <span className="muted">
                {r.createdAt?.toDate
                  ? r.createdAt.toDate().toLocaleDateString()
                  : ""}
              </span>
            </p>
            <p>{r.comment}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ReviewList;
