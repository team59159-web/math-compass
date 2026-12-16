export default function CompassLogo({
    className = 'h-10 w-10',
}: {
    className?: string;
}) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            viewBox="0 0 400 400"
            xmlns="http://www.w3.org/2000/svg"
        >
            <g
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="7"
            >
                <path d="M187 181 L143 294" />
                <path d="M213 181 L257 294" />
                <circle cx="200" cy="105" r="28" />
                <circle cx="200" cy="151" r="15" />
            </g>
        </svg>
    );
}
