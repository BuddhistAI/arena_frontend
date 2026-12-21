/** A field that people cannot see and must stay empty. Programs that fill
 *  every field fill it, and the server then saves nothing. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Leave this field empty
        <input type="text" name="leave_empty" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}
