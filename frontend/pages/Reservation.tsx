import ReservationForm from '../components/reservation/reservation-form'
import Gallery from '../components/about/gallery'

function Reservation() {
    return (
        <div className="w-full overflow-x-clip">
            <ReservationForm />
            <Gallery />
        </div>
    )
}

export default Reservation