import Foundation

func validateIOSLocationNumbers(timeout: Double, maximumAge: Double, distanceFilter: Double) -> String? {
    if !timeout.isFinite || timeout < 0 {
        return "timeout must be a finite number greater than or equal to 0."
    }
    if maximumAge.isNaN || maximumAge < 0 {
        return "maximumAge must be greater than or equal to 0."
    }
    if !distanceFilter.isFinite || distanceFilter < 0 {
        return "distanceFilter must be a finite number greater than or equal to 0."
    }
    return nil
}
