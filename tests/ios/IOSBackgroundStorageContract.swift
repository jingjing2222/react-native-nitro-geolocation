import Foundation

// These two types are supplied by the Nitro bridge in the native target.
enum BackgroundStorageOrder { case asc, desc }
final class NitroBackgroundLocation {}

private struct Record {
    let id: Int
    let createdAt: Double
}

@main
struct IOSBackgroundStorageContract {
    static func main() {
        let records = [
            Record(id: 1, createdAt: 500),
            Record(id: 2, createdAt: 400),
            Record(id: 3, createdAt: 500),
            Record(id: 4, createdAt: 600)
        ]
        let ascending = orderedBackgroundRows(records, by: \.createdAt)
        precondition(ascending.map(\.id) == [2, 1, 3, 4])
        let descending = orderedBackgroundRows(records, order: .desc, by: \.createdAt)
        precondition(descending.map(\.id) == [4, 3, 1, 2])
        precondition(orderedBackgroundRows(ascending, order: .asc, by: \.createdAt).map(\.id) == [2, 1, 3, 4])
        precondition(orderedBackgroundRows([Record](), order: .desc, by: \.createdAt).isEmpty)

        let module = NitroBackgroundLocation()
        func limited(_ value: Double?) -> [Int] {
            let count = module.safePrefixCount(value, defaultValue: 2, upperBound: descending.count)
            return descending.prefix(count).map(\.id)
        }
        precondition(limited(nil) == [4, 3])
        precondition(limited(0).isEmpty)
        precondition(limited(-1).isEmpty)
        precondition(limited(.nan).isEmpty)
        precondition(limited(.infinity).isEmpty)
        precondition(limited(1.99) == [4])
        precondition(limited(.greatestFiniteMagnitude) == [4, 3, 1, 2])
        print("iOS background storage ordering and bounds passed")
    }
}
