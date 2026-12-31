import Foundation

// A clock correction can make insertion order differ from recording time.
// Stable sorting preserves insertion order for equal timestamps.
func orderedBackgroundRows<Row>(
    _ rows: [Row],
    order: BackgroundStorageOrder? = nil,
    by createdAt: KeyPath<Row, Double>
) -> [Row] {
    let alreadyOrdered = !zip(rows, rows.dropFirst()).contains {
        $0.0[keyPath: createdAt] > $0.1[keyPath: createdAt]
    }
    let ascending = alreadyOrdered ? rows : rows.sorted {
        $0[keyPath: createdAt] < $1[keyPath: createdAt]
    }
    return order == .desc ? Array(ascending.reversed()) : ascending
}

extension NitroBackgroundLocation {
    func safePrefixCount(
        _ value: Double?,
        defaultValue: Int,
        upperBound: Int
    ) -> Int {
        let requested = value ?? Double(defaultValue)
        guard requested.isFinite, requested > 0 else { return 0 }
        return Int(min(requested.rounded(.down), Double(upperBound)))
    }

    func positiveFiniteInt(_ value: Double?, defaultValue: Int) -> Int {
        guard let value, value.isFinite, value > 0 else {
            return defaultValue
        }
        if value >= Double(Int.max) {
            return Int.max
        }
        return max(Int(value.rounded(.down)), 1)
    }
}
