use cofob_design_system::{
    Container, ContainerSize, Stack, StepState, Stepper, StepperItem, Text,
};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let checkout = window.use_keyed_state("checkout", cx, |_, _| SharedString::from("address"));
    let step = checkout.read(cx).clone();
    let order = window.use_keyed_state("order", cx, |_, _| SharedString::from("details"));
    let order_step = order.read(cx).clone();

    page(window, cx)
        .child(wide_example(
            "Basic",
            Stepper::new(
                "setup",
                "domain",
                [
                    StepperItem::new("account", "Account"),
                    StepperItem::new("domain", "Domain"),
                    StepperItem::new("review", "Review"),
                ],
            )
            .label("Site setup"),
        ))
        .child(wide_example(
            "Vertical",
            Stepper::new(
                "delivery",
                "sent",
                [
                    StepperItem::new("packed", "Packed").description("14 July"),
                    StepperItem::new("sent", "Sent").description("15 July"),
                    StepperItem::new("delivered", "Delivered").description("Expected on 17 July"),
                ],
            )
            .label("Delivery")
            .complete_label("Done")
            .vertical(),
        ))
        .child(wide_example(
            "Failed step",
            Stepper::new(
                "release",
                "test",
                [
                    StepperItem::new("build", "Build"),
                    StepperItem::new("test", "Test")
                        .description("2 tests failed")
                        .state(StepState::Error),
                    StepperItem::new("deploy", "Deploy"),
                ],
            )
            .label("Release")
            .error_label("Not passed"),
        ))
        .child(wide_example(
            "Controlled",
            Container::new().size(ContainerSize::Narrow).child(
                Stack::new()
                    .child(
                        Stepper::new(
                            "checkout",
                            step.clone(),
                            [
                                StepperItem::new("address", "Address"),
                                StepperItem::new("payment", "Payment"),
                                StepperItem::new("confirm", "Confirm"),
                            ],
                        )
                        .label("Checkout")
                        .on_step_change(move |step, _, cx| checkout.write(cx, step.clone())),
                    )
                    .child(Text::new(format!("Current step: {step}"))),
            ),
        ))
        .child(wide_example(
            "Disabled step",
            Stepper::new(
                "order",
                order_step,
                [
                    StepperItem::new("plan", "Plan"),
                    StepperItem::new("details", "Details"),
                    StepperItem::new("summary", "Summary").disabled(true),
                ],
            )
            .label("Order")
            .on_step_change(move |step, _, cx| order.write(cx, step.clone())),
        ))
}
