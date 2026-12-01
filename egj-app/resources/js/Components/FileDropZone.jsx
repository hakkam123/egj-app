import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');

// Matches a file against an <input accept> style list, e.g. ".pdf,.xlsx".
const matchesAccept = (file, accept) => {
    if (!accept) return true;
    const name = file.name.toLowerCase();
    return accept
        .split(',')
        .map(a => a.trim().toLowerCase())
        .filter(Boolean)
        .some(a => (a.startsWith('.') ? name.endsWith(a) : file.type === a));
};

let guardCount = 0;
const stopBrowserOpen = (e) => {
    if (hasFiles(e)) e.preventDefault();
};

/**
 * Wraps an upload area so files can be dragged & dropped onto it.
 * `children` may be a function receiving `isDragging` to style the active state.
 */
export default function FileDropZone({ accept, multiple = false, disabled = false, onFiles, className = '', children }) {
    const [isDragging, setIsDragging] = useState(false);
    const depth = useRef(0);

    // Stop the browser from opening a file dropped next to (not on) the zone,
    // which would navigate away and lose the whole form.
    useEffect(() => {
        if (guardCount++ === 0) {
            window.addEventListener('dragover', stopBrowserOpen);
            window.addEventListener('drop', stopBrowserOpen);
        }
        return () => {
            if (--guardCount === 0) {
                window.removeEventListener('dragover', stopBrowserOpen);
                window.removeEventListener('drop', stopBrowserOpen);
            }
        };
    }, []);

    const onDragEnter = (e) => {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        depth.current += 1;
        setIsDragging(true);
    };

    const onDragOver = (e) => {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    };

    const onDragLeave = (e) => {
        if (disabled || !hasFiles(e)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setIsDragging(false);
    };

    const onDrop = (e) => {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        e.stopPropagation();
        depth.current = 0;
        setIsDragging(false);

        const dropped = Array.from(e.dataTransfer.files || []);
        const valid = dropped.filter(f => matchesAccept(f, accept));
        const rejected = dropped.length - valid.length;

        if (rejected > 0) {
            toast.error(`${rejected} file(s) skipped: only ${accept} allowed.`);
        }
        if (valid.length === 0) return;

        if (!multiple && valid.length > 1) {
            toast.error('Only one file can be uploaded here. The first file was used.');
        }
        onFiles(multiple ? valid : [valid[0]]);
    };

    return (
        <div
            onDragEnter={onDragEnter}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={className}
            data-dragging={isDragging || undefined}
        >
            {typeof children === 'function' ? children(isDragging) : children}
        </div>
    );
}
