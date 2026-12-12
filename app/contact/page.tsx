import ContactForm from "../components/ContactForm";

export const metadata = {
	title: "Contact | Think Bigg Development",
	description: "Get in touch with Think Bigg Development about web, cloud, or consulting work.",
};

export default function ContactPage() {
	return (
		<div className="space-y-6 max-w-2xl mx-auto px-4">
			<div className="text-left">
				<h1 className="text-3xl font-pixel text-dracula-pink mb-4">Contact Me</h1>
				<p className="text-dracula-foreground">
					Have a project in mind or a question? Send me a message below and I&apos;ll get back to
					you within 48 hours. Prefer email? Reach me at{" "}
					<a href="mailto:contact@thinkbigg.dev" className="underline text-dracula-purple">
						contact@thinkbigg.dev
					</a>
					.
				</p>
			</div>

			<ContactForm />
		</div>
	);
}
