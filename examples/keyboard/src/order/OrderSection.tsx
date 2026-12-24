import { Section, Stack, Stepper, useToast } from "@cofob/design-system-react";
import { useState } from "react";
import type { Configuration } from "../config/options";
import { AddressStep } from "./AddressStep";
import { BasketStep } from "./BasketStep";
import { Confirmation } from "./Confirmation";
import { ReviewStep } from "./ReviewStep";
import { saveOrder, useOrder, type Order } from "./orderStore";
import type { Basket } from "./useBasket";
import { emptyAddress } from "./validate";

const steps = [
  { id: "basket", label: "Items" },
  { id: "address", label: "Address" },
  { id: "review", label: "Review" },
] as const;
type StepId = (typeof steps)[number]["id"];

/** The controls of the old step are gone, so the focus moves to the title. */
function focusTitle() {
  requestAnimationFrame(() => {
    const title = document.querySelector<HTMLElement>("#order h2")!;
    title.tabIndex = -1;
    title.focus();
  });
}

interface OrderSectionProps {
  config: Configuration;
  basket: Basket;
}

export function OrderSection({ config, basket }: OrderSectionProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<StepId>("basket");
  const [address, setAddress] = useState(emptyAddress);
  const order = useOrder();

  function go(next: StepId) {
    setStep(next);
    focusTitle();
  }

  function finish(sent: Order) {
    basket.clear();
    setStep("basket");
    toast({ title: "Order sent", description: sent.number, tone: "success" });
    focusTitle();
  }

  function close() {
    saveOrder(undefined);
    focusTitle();
  }

  const title = order ? `Order ${order.number}` : "Order";
  const currentIndex = steps.findIndex(({ id }) => id === step);
  return (
    <Section id="order" title={title} layout="side-by-side" spacing="lg">
      {order ? (
        <Confirmation order={order} onClose={close} />
      ) : (
        <Stack gap="lg">
          <Stepper
            label="Order steps"
            currentStep={step}
            items={steps.map((item, index) => ({ ...item, disabled: index > currentIndex }))}
            onStepChange={(id) => go(id as StepId)}
          />
          {step === "basket" && <BasketStep config={config} basket={basket} onNext={() => go("address")} />}
          {step === "address" && (
            <AddressStep
              address={address}
              onBack={() => go("basket")}
              onNext={(next) => {
                setAddress(next);
                go("review");
              }}
            />
          )}
          {step === "review" && (
            <ReviewStep
              config={config}
              basket={basket}
              address={address}
              onBack={() => go("address")}
              onSent={finish}
            />
          )}
        </Stack>
      )}
    </Section>
  );
}
