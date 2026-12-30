export default function QuantityProgress({ totalQuantity, availableQuantity }) {
  const claimed = Math.max(0, totalQuantity - availableQuantity)
  const percentage = totalQuantity > 0 ? Math.round((claimed / totalQuantity) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-xs text-stone-600">
        <span>{availableQuantity} available</span>
        <span>{claimed} claimed</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  )
}
