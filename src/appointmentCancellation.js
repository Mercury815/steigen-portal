// Share the cancellation scope between the confirmation screen and the mutation.
// Completed/cancelled visits remain historical records and are never changed.
export function cancellationTargets(order,appointment){
 return order.appointments.filter(a=>(a.id===appointment.id||appointment.group&&a.group===appointment.group)&&['booked','pending'].includes(a.status));
}
