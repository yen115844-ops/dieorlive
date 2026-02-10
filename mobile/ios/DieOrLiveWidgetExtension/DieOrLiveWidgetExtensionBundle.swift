//
//  DieOrLiveWidgetExtensionBundle.swift
//  DieOrLiveWidgetExtension
//
//  Created by MAC on 02/02/2026.
//

import WidgetKit
import SwiftUI

@main
struct DieOrLiveWidgetExtensionBundle: WidgetBundle {
    var body: some Widget {
        DieOrLiveWidgetExtension()
        DieOrLiveWidgetExtensionControl()
        DieOrLiveWidgetExtensionLiveActivity()
    }
}
