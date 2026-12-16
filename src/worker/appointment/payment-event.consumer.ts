import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { KafkaService } from '../../shared/kafka/kafka.service';
import { PAYMENT_TOPIC, parsePaymentEvent } from '../../shared/kafka/payment.topic';
import { kafkaGroupId, WorkerGroup } from '../worker-group';
import { AppointmentService } from './appointment.service';

/**
 * Consumes the Kafka "Payment" topic in the consumer group `worker-appointment`: every process of
 * the appointment worker group shares it, so each message is handled once.
 */
@Injectable()
export class PaymentEventConsumer implements OnApplicationBootstrap {
  private readonly logger = new Logger(PaymentEventConsumer.name);

  constructor(
    private readonly kafka: KafkaService,
    private readonly appointments: AppointmentService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.kafka.ensureTopic(PAYMENT_TOPIC);
    const consumer = this.kafka.consumer(kafkaGroupId(WorkerGroup.Appointment));
    await consumer.connect();
    await consumer.subscribe({ topic: PAYMENT_TOPIC, fromBeginning: true });
    await consumer.run({
      // A thrown error makes kafkajs retry the message, so a failed DB write isn't lost.
      eachMessage: async ({ message, partition }) => {
        const event = parsePaymentEvent(message.value);
        if (!event) {
          this.logger.warn(`Skipping malformed message at ${PAYMENT_TOPIC}[${partition}]@${message.offset}`);
          return;
        }
        const status = await this.appointments.applyPayment(event);
        this.logger.log(
          `Payment ${event.status} (requestTime ${event.requestTime}) for appointment ` +
            `${event.appointmentId}, tenant ${event.tenantId}` +
            (status ? ` → appointment ${status}` : ''),
        );
      },
    });
    this.logger.log(`Consuming ${PAYMENT_TOPIC} as ${kafkaGroupId(WorkerGroup.Appointment)}`);
  }
}
