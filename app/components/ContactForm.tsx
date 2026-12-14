"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";

type ContactFormValues = {
	name: string;
	email: string;
	message: string;
	website: string;
};

type SubmitStatus =
	| { state: "idle" }
	| { state: "success" }
	| { state: "error"; message: string };

const MESSAGE_MAX = 1000;

const inputClassName =
	"w-full px-4 py-2 bg-dracula-background/80 border-2 rounded-md focus:outline-none focus:ring-2 focus:ring-dracula-purple text-dracula-foreground placeholder:text-dracula-comment";

function fieldBorder(hasError: boolean) {
	return hasError ? "border-dracula-red" : "border-dracula-purple";
}

export default function ContactForm() {
	const [status, setStatus] = useState<SubmitStatus>({ state: "idle" });
	const {
		register,
		handleSubmit,
		reset,
		setError,
		watch,
		formState: { errors, isSubmitting },
	} = useForm<ContactFormValues>({
		defaultValues: { name: "", email: "", message: "", website: "" },
	});

	const messageLength = watch("message")?.length ?? 0;

	const onSubmit = async (values: ContactFormValues) => {
		setStatus({ state: "idle" });

		try {
			const response = await fetch("/api/contact", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(values),
			});
			const data = await response.json().catch(() => ({}));

			if (response.ok) {
				reset();
				setStatus({ state: "success" });
				return;
			}

			const fieldErrors: Partial<Record<keyof ContactFormValues, string[]>> =
				data.fieldErrors ?? {};
			for (const [field, messages] of Object.entries(fieldErrors)) {
				if (messages?.[0]) {
					setError(field as keyof ContactFormValues, { message: messages[0] });
				}
			}

			setStatus({
				state: "error",
				message: data.error ?? "Error sending message. Please try again.",
			});
		} catch {
			setStatus({
				state: "error",
				message: "Network error. Please check your connection and try again.",
			});
		}
	};

	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.5 }}
			className="space-y-6"
		>
			<form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
				<div className="space-y-2">
					<label htmlFor="name" className="block font-pixel text-sm text-dracula-foreground">
						Name
					</label>
					<input
						id="name"
						type="text"
						autoComplete="name"
						placeholder="Your name"
						aria-invalid={Boolean(errors.name)}
						aria-describedby={errors.name ? "name-error" : undefined}
						className={`${inputClassName} ${fieldBorder(Boolean(errors.name))}`}
						{...register("name", {
							validate: (v) => v.trim().length > 0 || "Please enter your name.",
							maxLength: { value: 100, message: "Name must be 100 characters or fewer." },
						})}
					/>
					{errors.name && (
						<p id="name-error" className="text-sm text-dracula-red">
							{errors.name.message}
						</p>
					)}
				</div>

				<div className="space-y-2">
					<label htmlFor="email" className="block font-pixel text-sm text-dracula-foreground">
						Email
					</label>
					<input
						id="email"
						type="email"
						autoComplete="email"
						placeholder="your.email@example.com"
						aria-invalid={Boolean(errors.email)}
						aria-describedby={errors.email ? "email-error" : undefined}
						className={`${inputClassName} ${fieldBorder(Boolean(errors.email))}`}
						{...register("email", {
							required: "Please enter your email address.",
							pattern: {
								value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
								message: "Please enter a valid email address.",
							},
							maxLength: { value: 100, message: "Email must be 100 characters or fewer." },
						})}
					/>
					{errors.email && (
						<p id="email-error" className="text-sm text-dracula-red">
							{errors.email.message}
						</p>
					)}
				</div>

				<div className="space-y-2">
					<label htmlFor="message" className="block font-pixel text-sm text-dracula-foreground">
						Message
					</label>
					<textarea
						id="message"
						rows={6}
						maxLength={MESSAGE_MAX}
						placeholder="Tell me about your project..."
						aria-invalid={Boolean(errors.message)}
						aria-describedby={errors.message ? "message-error" : "message-count"}
						className={`${inputClassName} ${fieldBorder(Boolean(errors.message))} resize-none`}
						{...register("message", {
							validate: (v) =>
								v.trim().length >= 10 || "Message must be at least 10 characters.",
							maxLength: {
								value: MESSAGE_MAX,
								message: `Message must be ${MESSAGE_MAX} characters or fewer.`,
							},
						})}
					/>
					<div className="flex justify-between gap-4 text-sm">
						<p id="message-error" className="text-dracula-red">
							{errors.message?.message}
						</p>
						<p id="message-count" className="text-dracula-comment shrink-0">
							{messageLength}/{MESSAGE_MAX}
						</p>
					</div>
				</div>

				{/* Honeypot: hidden from people, bots tend to fill it in */}
				<div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
					<label htmlFor="website">Website</label>
					<input id="website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
				</div>

				<button
					type="submit"
					disabled={isSubmitting}
					className={`w-full py-3 font-pixel ![text-shadow:none] text-sm sm:text-base rounded-md transition-colors duration-200 ${
						isSubmitting
							? "bg-dracula-comment text-dracula-foreground cursor-not-allowed"
							: "bg-dracula-pink hover:bg-dracula-purple text-dracula-background"
					}`}
				>
					{isSubmitting ? "Sending..." : "Send Message"}
				</button>
			</form>

			<div aria-live="polite">
				{status.state === "success" && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						className="p-4 bg-dracula-green/20 border border-dracula-green rounded-md"
					>
						<p className="text-dracula-green">
							Message sent! Thanks for reaching out. I&apos;ll get back to you within 48 hours.
						</p>
					</motion.div>
				)}

				{status.state === "error" && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						className="p-4 bg-dracula-red/20 border border-dracula-red rounded-md"
					>
						<p className="text-dracula-red">{status.message}</p>
					</motion.div>
				)}
			</div>
		</motion.div>
	);
}
