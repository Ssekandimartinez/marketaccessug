import { Form } from "./ui";

export const audiences = ["Buyer", "Seller", "Both", "Just exploring"];
export const tasks = [
  "Finding a product",
  "Contacting a seller",
  "Posting or managing an ad",
  "Messaging a buyer",
  "Reading or writing reviews",
  "Managing my account",
  "Other",
];
export const outcomes = ["Yes", "Partly", "No"];

function Question({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: string[];
}) {
  return (
    <label>
      {label}
      <select name={name} required defaultValue="">
        <option disabled value="">
          Choose an answer
        </option>
        {options.map((option, i) => (
          <option key={option} value={name === "ease" ? i + 1 : option}>
            {name === "ease" ? i + 1 + " · " : ""}
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function FeedbackForm() {
  return (
    <>
      <p>
        Only site administrators can see your answers. We do not attach your
        account to your response.
      </p>
      <Form a="survey">
        <Question
          name="audience"
          label="How did you use the site today?"
          options={audiences}
        />
        <Question
          name="task"
          label="What was your main task?"
          options={tasks}
        />
        <Question
          name="outcome"
          label="Did you complete it?"
          options={outcomes}
        />
        <Question
          name="ease"
          label="How easy was it?"
          options={[
            "Very difficult",
            "Difficult",
            "Neither easy nor difficult",
            "Easy",
            "Very easy",
          ]}
        />
        <label>
          What worked well or needs fixing? (optional)
          <textarea
            name="feedback"
            rows={4}
            maxLength={1500}
            placeholder="Please leave out personal and payment details."
          />
        </label>
        <button>Send feedback</button>
      </Form>
    </>
  );
}

export function SurveyPopup() {
  return (
    <dialog
      id="visit-feedback"
      className="testing-survey"
      aria-labelledby="feedback-title"
    >
      <button type="button" aria-label="Close survey" autoFocus>
        &times;
      </button>
      <h2 id="feedback-title">How did your visit go?</h2>
      <FeedbackForm />
      <p role="status" />
    </dialog>
  );
}

export function Survey({ sent }: { sent: boolean }) {
  return (
    <main className="testing-survey">
      <section className="panel">
        {sent ? (
          <>
            <h1 data-survey-sent="">Thanks for your feedback!</h1>
            <p>Your feedback has been recorded.</p>
            <a href="/listings">Back to listings</a>
          </>
        ) : (
          <>
            <h1>How did your visit go?</h1>
            <FeedbackForm />
          </>
        )}
      </section>
    </main>
  );
}
