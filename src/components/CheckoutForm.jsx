import { useState } from "react";

const MAHALLAHS = [
  "Ali",
  "Aminah",
  "Faruq",
  "Asiah",
  "Bilal",
  "Hafsa",
  "Uthman",
  "Zubair",
];

// Validation lives in a plain function so it is easy to test and to read.
function validate(values) {
  const errors = {};

  if (values.name.trim().length < 3) {
    errors.name = "Enter your name (at least 3 characters).";
  }

  if (!values.mahallah) {
    errors.mahallah = "Choose your mahallah.";
  }

  if (!values.pickupTime) {
    errors.pickupTime = "Choose a pickup time.";
  } else if (values.pickupTime < "07:00" || values.pickupTime > "22:00") {
    errors.pickupTime = "Pickup must be between 7:00 am and 10:00 pm.";
  }

  return errors;
}

// A CONTROLLED form: every input's value comes from state, and every change updates state.
function CheckoutForm({ onPlaceOrder, disabled = false, submitting = false }) {
  const [values, setValues] = useState({
    name: "",
    mahallah: "",
    pickupTime: "",
  });

  const [errors, setErrors] = useState({});

  const busy = disabled || submitting;

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    const found = validate(values);
    setErrors(found);

    if (Object.keys(found).length === 0) {
      onPlaceOrder(values);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h3>Checkout</h3>

      <label htmlFor="name">Name</label>

      <input
        id="name"
        name="name"
        value={values.name}
        onChange={handleChange}
        disabled={busy}
      />

      {errors.name && <p className="field-error">{errors.name}</p>}

      <label htmlFor="mahallah">Mahallah</label>

      <select
        id="mahallah"
        name="mahallah"
        value={values.mahallah}
        onChange={handleChange}
        disabled={busy}
      >
        <option value="">Select…</option>

        {MAHALLAHS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>

      {errors.mahallah && <p className="field-error">{errors.mahallah}</p>}

      <label htmlFor="pickupTime">Pickup time</label>

      <input
        id="pickupTime"
        name="pickupTime"
        type="time"
        value={values.pickupTime}
        onChange={handleChange}
        disabled={busy}
      />

      {errors.pickupTime && <p className="field-error">{errors.pickupTime}</p>}

      <button type="submit" className="btn" disabled={busy}>
        {submitting ? "Checking order..." : "Place order"}
      </button>
    </form>
  );
}

export default CheckoutForm;
