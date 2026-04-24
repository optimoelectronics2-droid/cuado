import { useId } from "react";

export const TextField = ({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => {
  const generatedId = useId();
  const id = props.id || generatedId;
  const name = props.name || generatedId;
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input {...props} id={id} name={name} />
    </label>
  );
};

export const NumberField = ({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => {
  const generatedId = useId();
  const id = props.id || generatedId;
  const name = props.name || generatedId;
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        {...props}
        id={id}
        name={name}
        type="number"
        inputMode="decimal"
        step={props.step || "0.01"}
        onWheel={(event) => {
          event.currentTarget.blur();
          props.onWheel?.(event);
        }}
      />
    </label>
  );
};

export const TextAreaField = ({
  label,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) => {
  const generatedId = useId();
  const id = props.id || generatedId;
  const name = props.name || generatedId;
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <textarea {...props} id={id} name={name} />
    </label>
  );
};

export const SelectField = ({
  label,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: React.ReactNode }) => {
  const generatedId = useId();
  const id = props.id || generatedId;
  const name = props.name || generatedId;
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <select {...props} id={id} name={name}>
        {children}
      </select>
    </label>
  );
};
