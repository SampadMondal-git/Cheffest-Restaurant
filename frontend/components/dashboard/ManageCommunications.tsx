import { useEffect, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Check, ChevronDown, Mail, MessageSquare, Send, Star, Trash2 } from "lucide-react";
import type {
	CommunicationKind,
	CommunicationRecord,
	CommunicationStatus,
	CommunicationStatusFilter,
} from "../../api/adminDashboard";
import {
	getCommunications,
	deleteCommunication,
	updateCommunicationStatus,
	updateFeedbackFeatured,
} from "../../api/adminDashboard";
import { useAuth } from "../../src/contexts/useAuth";
import Loader from "../global/loader";
import DashboardBackButton from "./DashboardBackButton";

const contactStatusOptions: { value: CommunicationStatus; label: string }[] = [
	{ value: "new", label: "New" },
	{ value: "seen", label: "Seen" },
	{ value: "in-progress", label: "In Progress" },
	{ value: "replied", label: "Replied" },
	{ value: "resolved", label: "Resolved" },
	{ value: "closed", label: "Closed" },
];
const feedbackStatusOptions: { value: CommunicationStatus; label: string }[] = [
	{ value: "new", label: "New" },
	{ value: "seen", label: "Seen" },
	{ value: "reviewed", label: "Reviewed" },
	{ value: "under-review", label: "Under Review" },
	{ value: "action-required", label: "Action Required" },
	{ value: "implemented", label: "Implemented" },
	{ value: "archived", label: "Archived" },
];
const getStatusOptions = (kind: CommunicationKind) =>
	kind === "feedback" ? feedbackStatusOptions : contactStatusOptions;
const getFilterOptions = (kind: CommunicationKind): { value: CommunicationStatusFilter; label: string }[] => [
	{ value: "all", label: "All statuses" },
	...getStatusOptions(kind),
];

function StatusDropdown({
	value,
	options,
	onChange,
	label,
	disabled = false,
}: {
	value: CommunicationStatusFilter;
	options: { value: CommunicationStatusFilter; label: string }[];
	onChange: (value: CommunicationStatusFilter) => void;
	label: string;
	disabled?: boolean;
}) {
	const [open, setOpen] = useState(false);
	const dropdownRef = useRef<HTMLDivElement>(null);
	const selectedOption = options.find((option) => option.value === value) ?? options[0];

	useEffect(() => {
		const closeOnOutsideClick = (event: MouseEvent) => {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
				setOpen(false);
			}
		};
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") setOpen(false);
		};
		document.addEventListener("mousedown", closeOnOutsideClick);
		document.addEventListener("keydown", closeOnEscape);
		return () => {
			document.removeEventListener("mousedown", closeOnOutsideClick);
			document.removeEventListener("keydown", closeOnEscape);
		};
	}, []);

	return (
		<div ref={dropdownRef} className="relative">
			<button
				type="button"
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-label={label}
				disabled={disabled}
				onClick={() => setOpen((isOpen) => !isOpen)}
				className="flex min-w-40 items-center justify-between gap-3 rounded-lg border border-orange-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-800 shadow-sm transition hover:border-[#ff9900] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 disabled:cursor-not-allowed disabled:opacity-60"
			>
				<span className="flex items-center gap-2">
					<span className={`h-2 w-2 rounded-full ${
						value === "resolved" || value === "implemented" ? "bg-green-500"
							: value === "replied" ? "bg-violet-500"
								: value === "seen" || value === "reviewed" || value === "under-review" || value === "in-progress" ? "bg-blue-500"
									: value === "action-required" ? "bg-amber-500"
										: value === "closed" || value === "archived" ? "bg-gray-500"
											: value === "new" ? "bg-[#ff9900]"
												: "bg-gray-400"
					}`} />
					{selectedOption.label}
				</span>
				<ChevronDown size={16} className={`text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
			</button>
			{open && (
				<div role="listbox" aria-label={label} className="absolute right-0 z-30 mt-2 min-w-full overflow-hidden rounded-lg border border-orange-100 bg-white p-1 shadow-xl">
					{options.map((option) => (
						<button
							key={option.value}
							type="button"
							role="option"
							aria-selected={value === option.value}
							onClick={() => {
								onChange(option.value);
								setOpen(false);
							}}
							className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-md px-3 py-2 text-left text-sm transition hover:bg-orange-50 ${value === option.value ? "font-semibold text-[#ff9900]" : "text-gray-700"}`}
						>
							{option.label}
							{value === option.value && <Check size={15} aria-hidden="true" />}
						</button>
					))}
										</div>
			)}
		</div>
	);
}

const formatDate = (date?: string) => {
	if (!date) return "Date unavailable";
	const parsedDate = new Date(date);
	return Number.isNaN(parsedDate.getTime())
		? "Date unavailable"
		: parsedDate.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};

function ManageCommunications() {
	const { user, loading: authLoading } = useAuth();
	const [searchParams] = useSearchParams();
	const [kind, setKind] = useState<CommunicationKind>(
		searchParams.get("type") === "feedback" ? "feedback" : "contact",
	);
	const [statusFilter, setStatusFilter] = useState<CommunicationStatusFilter>("all");
	const [page, setPage] = useState(1);
	const [records, setRecords] = useState<CommunicationRecord[]>([]);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const markingSeenIds = useRef(new Set<string>());
	const [total, setTotal] = useState(0);
	const [totalPages, setTotalPages] = useState(1);
	const [updating, setUpdating] = useState(false);
	const [updatingFeatured, setUpdatingFeatured] = useState(false);
	const [pendingDelete, setPendingDelete] = useState<CommunicationRecord | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [refreshKey, setRefreshKey] = useState(0);
	const [error, setError] = useState("");
	const [pendingStatus, setPendingStatus] = useState<CommunicationStatus | null>(null);
	const requestKey = `${kind}:${statusFilter}:${page}:${refreshKey}`;
	const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);
	const loading = !authLoading && user?.role?.toLowerCase() === "admin" &&
		loadedRequestKey !== requestKey;

	useEffect(() => {
		if (authLoading || user?.role?.toLowerCase() !== "admin") {
			return;
		}

		let active = true;

		getCommunications(kind, statusFilter, page)
			.then((response) => {
				if (!active) return;
				setError("");
				const nextRecords = Array.isArray(response.data) ? response.data : [];
				setRecords(nextRecords);
				setTotal(response.pagination?.total ?? nextRecords.length);
				setTotalPages(Math.max(1, response.pagination?.totalPages ?? 1));
				setSelectedId((currentId) =>
					nextRecords.some((record) => record._id === currentId)
						? currentId
						: nextRecords[0]?._id ?? null,
				);
			})
			.catch((requestError) => {
				if (!active) return;
				console.error("Failed to load communications", requestError);
				setError("Could not load this inbox. Please try again.");
				setRecords([]);
				setSelectedId(null);
			})
			.finally(() => {
				if (active) setLoadedRequestKey(requestKey);
			});

		return () => {
			active = false;
		};
	}, [authLoading, user?.role, kind, statusFilter, page, refreshKey, requestKey]);

	useEffect(() => {
		if (!pendingStatus && !pendingDelete) return;
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape" && !updating && !deleting) {
				setPendingStatus(null);
				setPendingDelete(null);
			}
		};
		document.addEventListener("keydown", closeOnEscape);
		return () => document.removeEventListener("keydown", closeOnEscape);
	}, [pendingStatus, pendingDelete, updating, deleting]);

	if (authLoading) return <Loader fullPage message="Checking access..." />;
	if (!user) return <Navigate to="/login" replace />;
	if (user.role?.toLowerCase() !== "admin") return <Navigate to="/dashboard" replace />;

	const selectedRecord = records.find((record) => record._id === selectedId) ?? null;

	const selectKind = (nextKind: CommunicationKind) => {
		setKind(nextKind);
		setPage(1);
		setSelectedId(null);
	};

	const selectRecord = async (record: CommunicationRecord) => {
		setSelectedId(record._id);
		if ((record.status ?? "new") !== "new") return;

		const requestKey = `${kind}:${record._id}`;
		if (markingSeenIds.current.has(requestKey)) return;
		markingSeenIds.current.add(requestKey);
		setError("");
		try {
			const updatedRecord = await updateCommunicationStatus(kind, record._id, "seen");
			setRecords((currentRecords) =>
				currentRecords.map((currentRecord) =>
					currentRecord._id === record._id ? updatedRecord : currentRecord,
				),
			);
			if (statusFilter === "new") setRefreshKey((key) => key + 1);
		} catch (requestError) {
			console.error("Failed to mark communication as seen", requestError);
			setError("Could not mark this entry as seen. Please try again.");
		} finally {
			markingSeenIds.current.delete(requestKey);
		}
	};

	const confirmStatusChange = async () => {
		if (!selectedRecord || !pendingStatus) return;
		setUpdating(true);
		setError("");
		try {
			await updateCommunicationStatus(kind, selectedRecord._id, pendingStatus);
			setPendingStatus(null);
			setRefreshKey((key) => key + 1);
		} catch (requestError) {
			console.error("Failed to update communication status", requestError);
			setError("Could not update the status. Please try again.");
		} finally {
			setUpdating(false);
		}
	};

	const confirmDelete = async () => {
		if (!pendingDelete) return;
		setDeleting(true);
		setError("");
		try {
			await deleteCommunication(kind, pendingDelete._id);
			setPendingDelete(null);
			if (records.length === 1 && page > 1) {
				setPage((current) => current - 1);
			} else {
				setRefreshKey((key) => key + 1);
			}
		} catch (requestError) {
			console.error("Failed to delete communication", requestError);
			setError(`Could not delete this ${kind === "contact" ? "message" : "feedback"}. Please try again.`);
		} finally {
			setDeleting(false);
		}
	};

	const toggleFeatured = async () => {
		if (!selectedRecord || kind !== "feedback") return;
		setUpdatingFeatured(true);
		setError("");
		try {
			await updateFeedbackFeatured(selectedRecord._id, !selectedRecord.isFeatured);
			setRefreshKey((key) => key + 1);
		} catch (requestError) {
			console.error("Failed to update featured feedback", requestError);
			setError("Could not update the featured testimonial option. Please try again.");
		} finally {
			setUpdatingFeatured(false);
		}
	};

	const emailSubject = selectedRecord?.subject
		? `Re: ${selectedRecord.subject}`
		: kind === "contact" ? "Re: Your message" : "Re: Your feedback";
	const pendingStatusLabel = getStatusOptions(kind).find((option) => option.value === pendingStatus)?.label;

	return (
		<div className="min-h-screen bg-linear-to-br from-[#fffaf3] to-[#ffe8c8] px-4 py-6 sm:px-6 lg:px-10">
			<div className="mx-auto max-w-7xl">
				<header className="mb-7 flex items-center gap-4">
					<DashboardBackButton />
					<div>
						<div className="inline-flex items-center gap-2 mb-2">
							<div className="w-3 h-3 bg-green-500 rounded-full"></div>
							<p className="text-sm font-semibold uppercase tracking-wide text-[#ff9900]">Communication Management</p>
						</div>
						<h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight text-gray-900">
							Manage Messages <span className="text-[#ff9900]">&amp; Feedback</span>
						</h1>
						<p className="mt-2 text-lg text-gray-600">Review and respond to customer messages and feedback.</p>
					</div>
				</header>

				<div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-orange-200">
					<div className="flex gap-2" role="tablist" aria-label="Communication type">
						<button
							type="button"
							role="tab"
							aria-selected={kind === "contact"}
							onClick={() => selectKind("contact")}
							className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${kind === "contact" ? "border-[#ff9900] text-gray-900" : "border-transparent text-gray-500 hover:text-gray-800"}`}
						>
							<MessageSquare size={17} aria-hidden="true" /> Messages
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={kind === "feedback"}
							onClick={() => selectKind("feedback")}
							className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${kind === "feedback" ? "border-[#ff9900] text-gray-900" : "border-transparent text-gray-500 hover:text-gray-800"}`}
						>
							<Mail size={17} aria-hidden="true" /> Feedback
						</button>
					</div>
					<label className="flex items-center gap-2 pb-2 text-sm text-gray-600">
						Status
						<StatusDropdown
							value={statusFilter}
							options={getFilterOptions(kind)}
							label="Filter communications by status"
							onChange={(value) => {
								setStatusFilter(value);
								setPage(1);
								setSelectedId(null);
							}}
						/>
					</label>
				</div>

				{error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}

				<div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
					<section aria-label={kind === "contact" ? "Messages" : "Feedback"}>
						<div className="mb-2 flex items-center justify-between">
							<h2 className="font-semibold text-gray-900">{total} {kind === "contact" ? "messages" : "feedback entries"}</h2>
							<span className="text-xs text-gray-500">Newest first</span>
						</div>
						{loading ? (
							<p className="py-10 text-center text-sm text-gray-500">Loading inbox...</p>
						) : records.length === 0 ? (
							<p className="border-y border-gray-200 py-10 text-center text-sm text-gray-500">
								No {kind === "contact" ? "messages" : "feedback"} found.
							</p>
						) : (
							<div className="divide-y divide-gray-200 border-y border-gray-200">
								{records.map((record) => {
									const recordStatus = record.status ?? "new";
									const isSelected = selectedId === record._id;
									return (
										<div key={record._id} className={`flex items-center gap-3 px-4 py-4 transition-colors hover:bg-orange-50 ${isSelected ? "bg-orange-50" : "bg-white/70"}`}>
											<button
												type="button"
												aria-pressed={isSelected}
												onClick={() => void selectRecord(record)}
												className="min-w-0 flex-1 cursor-pointer text-left"
											>
												<div className="min-w-0">
													<p className="truncate font-semibold text-gray-900">{record.name}</p>
													<p className="truncate text-sm text-gray-600">{record.email}</p>
													<p className="mt-1 truncate text-sm font-medium text-gray-800">
														{record.subject || "No subject"}
													</p>
													<p className="mt-1 line-clamp-2 text-sm text-gray-500">{record.message}</p>
													<p className="mt-2 text-xs text-gray-500">{formatDate(record.createdAt)}</p>
												</div>
											</button>
											<div className="flex shrink-0 items-center gap-1">
												{kind === "feedback" && record.isFeatured && (
													<span className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-amber-700 bg-amber-100">
														<Star size={12} fill="currentColor" aria-hidden="true" />
														Featured
													</span>
												)}
												<span className={`rounded px-2 py-1 text-xs font-medium ${
													recordStatus === "resolved" || recordStatus === "implemented" ? "bg-green-100 text-green-800"
														: recordStatus === "replied" ? "bg-violet-100 text-violet-800"
															: recordStatus === "seen" || recordStatus === "reviewed" || recordStatus === "under-review" || recordStatus === "in-progress" ? "bg-blue-100 text-blue-800"
																: recordStatus === "action-required" ? "bg-amber-100 text-amber-800"
																	: recordStatus === "closed" || recordStatus === "archived" ? "bg-gray-100 text-gray-800"
																	: "bg-orange-100 text-orange-800"
												}`}>
													{getStatusOptions(kind).find((option) => option.value === recordStatus)?.label ?? "New"}
												</span>
												<button
													type="button"
													aria-label={`Delete ${kind === "contact" ? "message" : "feedback"} from ${record.name}`}
													title={`Delete ${kind === "contact" ? "message" : "feedback"}`}
													disabled={deleting}
													onClick={() => setPendingDelete(record)}
													className="cursor-pointer rounded-md p-2 text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
												>
													<Trash2 size={18} aria-hidden="true" />
												</button>
											</div>
										</div>
									);
								})}
							</div>
						)}
						<div className="mt-3 flex items-center justify-between text-sm text-gray-600">
							<span>Page {page} of {totalPages}</span>
							<div className="flex gap-2">
								<button
									type="button"
									onClick={() => setPage((current) => Math.max(1, current - 1))}
									disabled={page <= 1 || loading}
									className="rounded border border-gray-300 bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
								>
									Previous
								</button>
								<button
									type="button"
									onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
									disabled={page >= totalPages || loading}
									className="rounded border border-gray-300 bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
								>
									Next
								</button>
							</div>
						</div>
					</section>

					<section aria-label="Selected communication" className="border-t border-gray-200 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
						{loading && !selectedRecord ? (
							<p className="py-10 text-sm text-gray-500">Loading details...</p>
						) : !selectedRecord ? (
							<p className="py-10 text-sm text-gray-500">Select an entry to read its full details.</p>
						) : (
							<article>
								<div className="mb-5 flex flex-wrap items-start justify-between gap-4">
									<div>
										<p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
											{kind === "contact" ? "Message" : "Feedback"}
										</p>
										<h2 className="mt-1 text-xl font-bold text-gray-900">{selectedRecord.subject || "No subject"}</h2>
									</div>
									<label className="flex items-center gap-2 text-sm text-gray-600">
										Status
										<StatusDropdown
											value={selectedRecord.status ?? "new"}
											options={getStatusOptions(kind)}
											label="Change communication status"
											disabled={updating}
											onChange={(value) => {
												if (value !== "all" && value !== (selectedRecord.status ?? "new")) {
													setPendingStatus(value);
												}
											}}
										/>
									</label>
								</div>
								<dl className="mb-5 grid grid-cols-1 gap-3 border-y border-gray-200 py-4 text-sm sm:grid-cols-2">
									<div>
										<dt className="text-xs font-medium uppercase text-gray-500">From</dt>
										<dd className="mt-1 font-medium text-gray-900">{selectedRecord.name}</dd>
									</div>
									<div>
										<dt className="text-xs font-medium uppercase text-gray-500">Received</dt>
										<dd className="mt-1 text-gray-800">{formatDate(selectedRecord.createdAt)}</dd>
									</div>
									<div>
										<dt className="text-xs font-medium uppercase text-gray-500">Email</dt>
										<dd className="mt-1 break-all text-gray-800">{selectedRecord.email}</dd>
									</div>
									{kind === "contact" && selectedRecord.phone && (
										<div>
											<dt className="text-xs font-medium uppercase text-gray-500">Phone</dt>
											<dd className="mt-1 text-gray-800">{selectedRecord.phone}</dd>
										</div>
									)}
									{kind === "feedback" && selectedRecord.city && (
										<div>
											<dt className="text-xs font-medium uppercase text-gray-500">City</dt>
											<dd className="mt-1 text-gray-800">{selectedRecord.city}</dd>
										</div>
									)}
								</dl>
								<p className="whitespace-pre-wrap text-sm leading-6 text-gray-800">{selectedRecord.message}</p>
								{error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
								<div className="mt-6 flex flex-wrap gap-3">
									<a
										href={`mailto:${encodeURIComponent(selectedRecord.email)}?subject=${encodeURIComponent(emailSubject)}`}
										className="inline-flex items-center gap-2 rounded-md bg-[#ff9900] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#e88800] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9900] focus-visible:ring-offset-2"
									>
										<Send size={16} aria-hidden="true" /> Reply by email
									</a>
									{kind === "feedback" && (
										<button
											type="button"
											disabled={updatingFeatured}
											onClick={() => void toggleFeatured()}
											className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
												selectedRecord.isFeatured
													? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
													: "border-gray-300 bg-white text-gray-700 hover:border-amber-300 hover:bg-amber-50"
											}`}
										>
											<Star size={16} fill={selectedRecord.isFeatured ? "currentColor" : "none"} aria-hidden="true" />
											{updatingFeatured
												? "Updating..."
												: selectedRecord.isFeatured
													? "Remove from featured testimonials"
													: "Mark as featured testimonial"}
										</button>
									)}
								</div>
							</article>
						)}
					</section>
				</div>
			</div>
			{pendingStatus && (
				<div
					className="fixed inset-0 z-60 flex items-center justify-center bg-gray-950/45 p-4"
					onMouseDown={(event) => {
						if (event.target === event.currentTarget && !updating) setPendingStatus(null);
					}}
				>
					<section role="alertdialog" aria-modal="true" aria-labelledby="status-confirm-title" className="w-full max-w-md rounded-xl border border-orange-100 bg-white p-6 shadow-2xl">
						<p className="text-xs font-semibold uppercase tracking-wide text-[#c76b00]">Confirm status change</p>
						<h2 id="status-confirm-title" className="mt-2 text-xl font-bold text-gray-900">Move to {pendingStatusLabel}?</h2>
						<p className="mt-2 text-sm leading-6 text-gray-600">
							This {kind === "contact" ? "message" : "feedback entry"} from {selectedRecord?.name} will be marked {pendingStatusLabel?.toLowerCase()}.
						</p>
						{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
						<div className="mt-6 flex justify-end gap-3">
							<button type="button" disabled={updating} onClick={() => setPendingStatus(null)} className="cursor-pointer rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
								Cancel
							</button>
							<button type="button" disabled={updating} onClick={() => void confirmStatusChange()} className="cursor-pointer rounded-md bg-[#ff9900] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e88800] disabled:cursor-not-allowed disabled:opacity-60">
								{updating ? "Saving..." : "Confirm"}
							</button>
						</div>
					</section>
				</div>
			)}
			{pendingDelete && (
				<div
					className="fixed inset-0 z-60 flex items-center justify-center bg-gray-950/45 p-4"
					onMouseDown={(event) => {
						if (event.target === event.currentTarget && !deleting) setPendingDelete(null);
					}}
				>
					<section role="alertdialog" aria-modal="true" aria-labelledby="delete-confirm-title" className="w-full max-w-md rounded-xl border border-red-100 bg-white p-6 shadow-2xl">
						<p className="text-xs font-semibold uppercase tracking-wide text-red-600">Confirm deletion</p>
						<h2 id="delete-confirm-title" className="mt-2 text-xl font-bold text-gray-900">
							Delete this {kind === "contact" ? "message" : "feedback"}?
						</h2>
						<p className="mt-2 text-sm leading-6 text-gray-600">
							This {kind === "contact" ? "message" : "feedback entry"} from {pendingDelete.name} will be permanently deleted.
						</p>
						{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
						<div className="mt-6 flex justify-end gap-3">
							<button type="button" disabled={deleting} onClick={() => setPendingDelete(null)} className="cursor-pointer rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
								Cancel
							</button>
							<button type="button" disabled={deleting} onClick={() => void confirmDelete()} className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60">
								<Trash2 size={16} aria-hidden="true" />
								{deleting ? "Deleting..." : "Delete"}
							</button>
						</div>
					</section>
				</div>
			)}
		</div>
	);
}

export default ManageCommunications;
