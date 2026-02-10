//
//  DieOrLiveWidgetExtensionLiveActivity.swift
//  DieOrLiveWidgetExtension
//
//  Created by MAC on 02/02/2026.
//

import ActivityKit
import WidgetKit
import SwiftUI

struct DieOrLiveWidgetExtensionAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        // Dynamic stateful properties about your activity go here!
        var emoji: String
    }

    // Fixed non-changing properties about your activity go here!
    var name: String
}

struct DieOrLiveWidgetExtensionLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DieOrLiveWidgetExtensionAttributes.self) { context in
            // Lock screen/banner UI goes here
            VStack {
                Text("Hello \(context.state.emoji)")
            }
            .activityBackgroundTint(Color.cyan)
            .activitySystemActionForegroundColor(Color.black)

        } dynamicIsland: { context in
            DynamicIsland {
                // Expanded UI goes here.  Compose the expanded UI through
                // various regions, like leading/trailing/center/bottom
                DynamicIslandExpandedRegion(.leading) {
                    Text("Leading")
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text("Trailing")
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text("Bottom \(context.state.emoji)")
                    // more content
                }
            } compactLeading: {
                Text("L")
            } compactTrailing: {
                Text("T \(context.state.emoji)")
            } minimal: {
                Text(context.state.emoji)
            }
            .widgetURL(URL(string: "http://www.apple.com"))
            .keylineTint(Color.red)
        }
    }
}

extension DieOrLiveWidgetExtensionAttributes {
    fileprivate static var preview: DieOrLiveWidgetExtensionAttributes {
        DieOrLiveWidgetExtensionAttributes(name: "World")
    }
}

extension DieOrLiveWidgetExtensionAttributes.ContentState {
    fileprivate static var smiley: DieOrLiveWidgetExtensionAttributes.ContentState {
        DieOrLiveWidgetExtensionAttributes.ContentState(emoji: "😀")
     }
     
     fileprivate static var starEyes: DieOrLiveWidgetExtensionAttributes.ContentState {
         DieOrLiveWidgetExtensionAttributes.ContentState(emoji: "🤩")
     }
}

#Preview("Notification", as: .content, using: DieOrLiveWidgetExtensionAttributes.preview) {
   DieOrLiveWidgetExtensionLiveActivity()
} contentStates: {
    DieOrLiveWidgetExtensionAttributes.ContentState.smiley
    DieOrLiveWidgetExtensionAttributes.ContentState.starEyes
}
