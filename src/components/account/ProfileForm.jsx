import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";
import { Button, Input } from "../common";
import { usersService } from "../../api/backend";
import { useUpdateAccount } from "../../hooks/useUpdateAccount";
import { PROFILE_LIMITS } from "./limits";

const toValues = (user) => ({ name: user.name || "", bio: user.bio || "" });

// Edit name + bio. Saving updates "user:me", so the header follows.
const ProfileForm = ({ user }) => {
  const bioId = useId();
  const { register, handleSubmit, reset, watch, formState } = useForm({ defaultValues: toValues(user) });
  const { errors, isDirty } = formState;
  const save = useUpdateAccount((values) => usersService.updateProfile(values));
  const bioLength = watch("bio")?.length || 0;

  // Keep the form in sync when the user changes elsewhere (e.g. revalidation).
  useEffect(() => reset(toValues(user)), [user, reset]);

  const onSubmit = (values) => save.mutate({ name: values.name.trim(), bio: values.bio.trim() });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <Input
        label="Name"
        placeholder="Your name"
        error={errors.name?.message}
        {...register("name", {
          validate: (value) => Boolean(value.trim()) || "Name is required",
          maxLength: { value: PROFILE_LIMITS.NAME_MAX, message: `At most ${PROFILE_LIMITS.NAME_MAX} characters` },
        })}
      />

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor={bioId} className="text-sm font-medium text-slate-700">Bio</label>
          <span className={`text-xs ${bioLength > PROFILE_LIMITS.BIO_MAX ? "text-red-600" : "text-slate-400"}`}>
            {bioLength}/{PROFILE_LIMITS.BIO_MAX}
          </span>
        </div>
        <textarea
          id={bioId}
          rows={3}
          placeholder="A line or two about you"
          aria-invalid={!!errors.bio}
          className={`w-full resize-none px-3 py-2 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 border outline-none transition-colors duration-150 focus:ring-2 ${
            errors.bio
              ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
              : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
          }`}
          {...register("bio", {
            maxLength: { value: PROFILE_LIMITS.BIO_MAX, message: `At most ${PROFILE_LIMITS.BIO_MAX} characters` },
          })}
        />
        {errors.bio && <p className="mt-1 text-xs text-red-600">{errors.bio.message}</p>}
      </div>

      {save.error && <p className="text-sm text-red-600" role="alert">{save.error.message}</p>}

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={() => reset(toValues(user))} disabled={!isDirty || save.isPending}>
          Reset
        </Button>
        <Button type="submit" disabled={!isDirty || save.isPending}>
          {save.isPending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
};

export default ProfileForm;
