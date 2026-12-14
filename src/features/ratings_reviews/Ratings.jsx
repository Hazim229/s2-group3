// Features : Ratings
// Owner : 2416443 @ Dinie
//Function :  Main component for the Ratings and Reviews feature. Connects the rating form and review list.
// Features : Ratings
// Owner : 2416443 @ Dinie
// Shows the reviews of one vendor. Put it on the vendor page: <Ratings vendorId={id} />
// Writing a review happens from the Orders page (RatingForm), because a review belongs to a collected order.
import ReviewList from "./ReviewList.jsx";
import "./ratings.css";

export default function Ratings({ vendorId }) {
  return (
    <section className="ratings">
      <h3 className="section-title">Ratings and reviews</h3>
      <ReviewList vendorId={vendorId} />
    </section>
  );
}
