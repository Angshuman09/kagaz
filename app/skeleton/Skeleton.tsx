interface SkeletonProps {
    className?: string
}

export const Skeleton = ({ className = "" }: SkeletonProps) => {
    return (
        <div
            className={`animate-pulse bg-[#ECEAE4] rounded-[10px] ${className}`}
        />
    )
}
